<template>
  <s-pdf-render
    v-model="showPdf"
    :src="pdfUrl"
    title="Document"
    :top="false"
  />

  <s-auto-table
    v-model:pagination="pagination"
    :app="app"
    :model="model"
    :schema="schema"
    :rows="rows"
    :columns="columns"
    :fields="fields"
    :actions="actions"
    :loading="loading"
    :ignoreFields="ignoreFields"
    :config="config"
    :row-editable="rowEditable"
    @request="onRequest"
    @create="openCreate"
    @pdf="openPdf"
    @pdf_list="openpdf_list"
    @edit="openEdit"
    @delete="onDelete"
    @filter="showFilter = true"
    @inline-patch="onInlinePatch"
    @run-action="onRunAction"
    @refresh="loadData"
    @objects="onChangeObjects"
    @hard_delete="onHardDelete"
    @restore="onRestore"
    @bulk="onBulk"
    @search="onSearch"
  />

  <s-form-modal
    v-model="showForm"
    :store="store"
    :ignoreFields="ignoreFields"
    :width="formWidth"
    @saved="onSaved"
    :schema="schema"
    @delete="onDelete"
  />

  <s-auto-filter
    v-model="showFilter"
    :fields="fields"
    :ignoreFields="ignoreFieldsFilter"
    @apply="onApplyFilter"
    :schema="schema"
  />
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { debounce } from 'quasar'
import { tdc } from '../../services/translation'
import { HTTPAuth, HTTPAuthBlob, url } from '../../services/api'
import { buildFormFromSchema } from '../../utils/autoForm'
import {
  resolveActionEndpoint,
  resolvePdfDetailEndpoint
} from '../../utils/schema'
import { useUserStore } from '../../stores/UserStore'
import { AlertSuccess, AlertWarning } from '../../boot/alerts'
import { sDialog } from '../../services/dialog'
import { applyFieldAccess } from '../../utils/fieldAccess'
import { pdfBlobUrl, forgetPdf } from '../../utils/pdfFile'

const User = useUserStore()
const emit = defineEmits(['runaction'])



const props = defineProps({
  app: { type: String, required: true },
  model: { type: String, required: true },
  route: {
    type: [String, Object],  default: null
  },
  ignoreFields: {
    type: Array,
    default: () => [  'created_at', 'updated_at', 'created_by', 'updated_by'  ]
  },
  ignoreFieldsFilter: {
    type: Array,
    default: () => [  'created_at', 'updated_at', 'created_by', 'updated_by'  ]
  },

  // width of the add/edit form modal (see FormModal): full width by default
  formWidth: {
    type: String,
    default: '100%'
  },

  extraActions: {
    type: Array,
    default: () => []
  },

  // optional per-row rule for the Edit action (e.g. only the author, within a window): row => boolean
  rowEditable: {
    type: Function,
    default: null
  }
})

const schema = ref(null)
const fields = ref([])
const actions = ref([])
const config = ref({})
const rows = ref([])
const filters = ref({})
const loading = ref(false)
const showForm = ref(false)
const showFilter = ref(false)
const selectedRow = ref(null)
const showPdf = ref(false)
const pdfUrl = ref(null)

const store = reactive({
  fields: [],
  saving: false,
  app: null,
  model: null,
  data: null,
  form: null,
  // the form modal (FormComponent) saves to `${store.safeUrl}/`: the same
  // endpoint this list reads (the schema's, else "app/models/"). Without it
  // "New" and "Edit" posted to /api/undefined/.
  get safeUrl () {
    return modelEndpoint.value.replace(/\/+$/, '')
  }
})

const pagination = ref({
  page: 1,
  rowsPerPage: 10,
  rowsNumber: 0,
  sortBy: 'id',
  descending: true
})

const modelEndpoint = computed(
  () =>
    schema.value?.model?.endpoint ||
    `${props.app}/${props.model.toLowerCase()}s/`
)


const columns = computed(() => [
  {
    name: '__actions',
    label: tdc('Actions'),
    field: '__lactions',
    sortable: false,
    align: 'left',
    headerClasses: 'text-left'
  },

  // a write_only field (field-level authorization: may change, may not
  // view) has no value to show in a column
  ...fields.value.filter(field => !field.write_only).map(field => ({
    name: field.name,
    label: field.label,
    field: field.name,
    sortable: true,
    align: 'left'
  })),

  {
    name: '__actions',
    label: tdc('Actions'),
    field: '__ractions',
    sortable: false,
    align: 'right',
    headerClasses: 'text-right'
  }
])

const requestParams = computed(() => ({
  page: pagination.value.page,
  page_size: pagination.value.rowsPerPage,
  ordering: pagination.value.sortBy
    ? `${pagination.value.descending ? '-' : ''}${pagination.value.sortBy}`
    : undefined,
  ...filters.value
}))

function endpoint(value, params) {
  return url({ type: 'u', url: value, params })
}

function hasPermission(permission) {
  return !permission || User.can(permission)
}

function showPdfBlob(response) {
  if (pdfUrl.value) {
    URL.revokeObjectURL(pdfUrl.value)
    forgetPdf(pdfUrl.value)
  }

  pdfUrl.value = pdfBlobUrl(response)

  showPdf.value = true
}

async function init() {
  if (!props.app || !props.model) return

  let data
  try {
    data = await buildFormFromSchema({
      app: props.app,
      model: props.model
    })
  } catch (e) {
    // A schema-fetch failure the HTTPAuth interceptor doesn't silently
    // recover from (see loadData()'s own catch for the same reasoning)
    // otherwise left this watcher effect thrown and unresolved -
    // schema.value/fields.value never get set, so the table never even
    // gets its columns, let alone rows, with no visible sign why.
    console.error('AutoCrud init error', e)
    return
  }

  schema.value = data.schema
  fields.value = applyFieldAccess(data.fields, perm => User.can(perm))
  actions.value = [...data.actions, ...props.extraActions]
  config.value = data.config

  const ordering = data.schema?.pagination?.default_ordering || '-id'

  Object.assign(pagination.value, {
    rowsPerPage: data.schema?.pagination?.page_size || 10,
    descending: ordering.startsWith('-'),
    sortBy: ordering.replace(/^-/, '')
  })

  Object.assign(store, {
    fields: fields.value,
    app: props.app,
    model: props.model
  })

  await loadData()
}

let lastToken = 0

async function loadData(token = null) {
  if (!schema.value) return

  loading.value = true

  try {
    const { data } = await HTTPAuth.get(
      endpoint(modelEndpoint.value, requestParams.value)
    )

    if (token && token !== lastToken) return

    rows.value = data?.results || data || []
    pagination.value.rowsNumber = data?.count ?? rows.value.length
  } catch (e) {
    // Without this, a request that fails for a reason the HTTPAuth
    // interceptor doesn't silently retry (services/api.js only retries
    // an expired access token or RESAAS context) left rows/pagination
    // at whatever they were before - the table renders its columns but
    // stays permanently empty, with only a transient Alert() toast
    // (easy to miss) as any indication something went wrong. Reset to
    // an explicit empty state so it's visibly "no data", not a table
    // that silently never populated.
    console.error('AutoCrud loadData error', e)

    if (!token || token === lastToken) {
      rows.value = []
      pagination.value.rowsNumber = 0
    }
  } finally {
    if (!token || token === lastToken) loading.value = false
  }
}

function onRequest({ pagination: value }) {
  Object.assign(pagination.value, value)
  loadData()
}

function openCreate() {
  selectedRow.value = null
  store.form = null
  showForm.value = true
}

function openEdit(row) {
  selectedRow.value = row
  store.form = row
  showForm.value = true
}

async function openPdf(row) {
  const pdf = schema.value?.pdf

  if (
    !pdf?.detail ||
    !hasPermission(pdf.detail_permission)
  ) return

  const pdfEndpoint = resolvePdfDetailEndpoint(schema.value, row)
  if (!pdfEndpoint) return

  showPdfBlob(await HTTPAuthBlob.get(endpoint(pdfEndpoint)))
}

async function openpdf_list() {
  const pdf = schema.value?.pdf

  if (
    !pdf?.list ||
    !hasPermission(pdf.list_permission) ||
    !pdf.list_endpoint
  ) return

  showPdfBlob(await HTTPAuthBlob.get(
    endpoint(pdf.list_endpoint, requestParams.value)
  ))
}

async function onDelete(row) {
  if (schema.value?.operations?.delete === false) return
  if (!hasPermission(schema.value?.permissions?.delete)) return

  await HTTPAuth.delete(
    endpoint(`${modelEndpoint.value}${row.id}/`)
  )

  await loadData()
}

async function onHardDelete(row) {
  if (!hasPermission(schema.value?.permissions?.hard_delete)) return

  await HTTPAuth.delete(
    endpoint(`${modelEndpoint.value}${row.id}/hard_delete/`)
  )

  await loadData()
}

async function onRestore(row) {
  if (!hasPermission(schema.value?.permissions?.restore)) return

  await HTTPAuth.post(
    endpoint(`${modelEndpoint.value}${row.id}/restore/`),
    {}
  )

  await loadData()
}

// the selected rows (AutoTable): delete or restore each through the same
// endpoints as one row, after one confirmation; a failure does not stop the
// others, and the result says how many went through
function onBulk ({ type, rows }) {
  const restore = type === 'restore'
  if (!rows?.length) return
  if (!hasPermission(schema.value?.permissions?.[restore ? 'restore' : 'delete'])) return
  if (!restore && schema.value?.operations?.delete === false) return
  sDialog({
    title: tdc(restore ? 'Restore selected' : 'Delete selected'),
    message: `${tdc(restore ? 'Restore the selected records?' : 'Delete the selected records?')} (${rows.length})`,
    persistent: true,
    ok: { label: tdc(restore ? 'Restore' : 'Delete'), color: restore ? 'positive' : 'negative', flat: true },
    cancel: { label: tdc('Cancel'), flat: true }
  }).onOk(async () => {
    let done = 0
    let failed = 0
    for (const row of rows) {
      try {
        if (restore) await HTTPAuth.post(endpoint(`${modelEndpoint.value}${row.id}/restore/`), {})
        else await HTTPAuth.delete(endpoint(`${modelEndpoint.value}${row.id}/`))
        done += 1
      } catch {
        failed += 1
      }
    }
    if (done) AlertSuccess(`${tdc(restore ? 'Records restored' : 'Records deleted')}: ${done}`)
    if (failed) AlertWarning(`${tdc('Could not process')}: ${failed}`)
    await loadData()
  })
}

async function onSaved() {
  showForm.value = false
  await loadData()
}

function clean(object) {
  return Object.fromEntries(
    Object.entries(object || {}).filter(
      ([, value]) =>
        value !== null &&
        value !== undefined &&
        value !== ''
    )
  )
}

function onApplyFilter(payload = {}) {
  const { __resetPage, ...realFilters } = payload

  filters.value = clean({
    ...filters.value,
    ...realFilters
  })

  if (__resetPage) pagination.value.page = 1

  showFilter.value = false
  loadData()
}

async function onInlinePatch({ id, field, value }) {
  if (schema.value?.operations?.update === false) return
  if (!hasPermission(schema.value?.permissions?.change)) return

  try {
    // a list has no field on screen: the refusal names its own reason
    await HTTPAuth.patch(
      endpoint(`${modelEndpoint.value}${id}/`),
      { [field]: value },
      { showFieldErrors: true }
    )
  } catch {
    // shown by the API client (boot/alerts.js); the row reloads as it is
  }

  await loadData()
}

async function onRunAction(action, row) {
  if (!action || !hasPermission(action.permission)) return

  if (action.action) emit('runaction', action, row)

  if (action.autorequest !== true) {
    return
  }

  const actionUrl = resolveActionEndpoint(action, row)
  if (!actionUrl) return

  // action.method is already the single, unambiguous primary method
  // resolved by the backend (ResaasSchemaBuilder.build_actions) - the
  // frontend just trusts it instead of re-deriving it locally.
  const method = String(action.method || 'POST').trim().toUpperCase()

  if (method === 'GET') {
    await HTTPAuth.get(endpoint(actionUrl))
  } else {
    await HTTPAuth.request({
      method,
      url: endpoint(actionUrl),
      data: {}
    })
  }

  await loadData()
}

async function onChangeObjects(value) {
  filters.value.objects = value
  pagination.value.page = 1
  await loadData()
}

const onSearch = debounce(async value => {
  const search = (value || '').trim()
  if (filters.value.search === search) return

  const token = ++lastToken

  filters.value = {
    ...filters.value,
    search
  }

  pagination.value.page = 1
  await loadData(token)
}, 400)

watch(
  () => [props.app, props.model],
  ([app, model]) => {
    if (app && model) init()
  },
  { immediate: true }
)

// pages that run their own actions (@runaction) refresh the list after them
defineExpose({ reload: () => loadData() })
</script>