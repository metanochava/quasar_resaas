<script setup>
import { ref, computed, watch } from 'vue'
import { useQuasar } from 'quasar'
import { tdc } from '../../services/translation'
import { groupLabel } from '../../utils/groupLabel'
import { useRouter } from 'vue-router'

import { useActionStore } from '../../stores/ActionStore'
import { useUserStore } from '../../stores/UserStore'
import { DEFAULT_UI, DEFAULT_PAGINATION, DEFAULT_PDF } from '../../utils/schema'
import { statusColor, statusValue, stateLabel, isToggleState, isStatusField } from '../../utils/status'
import { ds, isDateLike } from '../../services/data'
import { isHexColor, isE164 } from '../../utils/cellValue'
import { isJsonValue, isHtmlValue } from '../../utils/cellKinds'
import { isFileValue } from '../../utils/cellFiles'
import { isReferenceValue } from '../../utils/cellRefs'
import ColorCell from './ColorCell.vue'
import PhoneCell from './PhoneCell.vue'
import JsonCell from './JsonCell.vue'
import EditorCell from './EditorCell.vue'
import FileCell from './FileCell.vue'


const User =useUserStore()

const actionStore = useActionStore()


// A cell that shows a Group (the name column of the Group list itself, or
// any relation column pointing at the Group model) is shown in the user's
// language; the raw name stays what is edited/sent.
function isGroupColumn(col) {
  if (!col) return false

  if (String(props.model || '').toLowerCase() === 'group' && col.name === 'name') return true

  const field = props.fields.find(f => f.name === col.name)

  return /(^|\.)group$/i.test(String(field?.relation || ''))
}

function resolveValue(val, col) {
  const shown = resolveRawValue(val)

  return isGroupColumn(col) && typeof shown === 'string' ? groupLabel(shown) : shown
}

function resolveRawValue(val) {
  try {
    const parsed = typeof val === 'string' ? JSON.parse(val) : val

    // 🔥 ARRAY (M2M)
    if (Array.isArray(parsed)) {
      return parsed.map(x => x?.label || x).join(', ')
    }

    // 🔥 OBJETO (FK)
    if (parsed && typeof parsed === 'object') {
      if ('label' in parsed) return parsed.label
      if ('url' in parsed) return parsed.url
    }

    return val
  } catch {
    return val
  }
}

// A status column (status, <x>_status) is shown as a coloured badge.
function statusItem(row, name) {
  return isStatusField(name) ? firstItem(row, name) : null
}

// Date and date-time cells use the platform format (ds); time-only fields
// and non-date values are shown as they are.
function isDateColumn(name, value) {
  const type = getField(name)?.type

  if (type === 'DateField' || type === 'DateTimeField') return true
  if (type === 'TimeField') return false

  return isDateLike(value)
}

function shownValue(col, value) {
  if (isDateColumn(col?.name, value)) return ds(value)

  return isGroupColumn(col) ? groupLabel(value) : value
}

function isBoolean(val) {
  return ['true','false', true, false].includes(val)
}

function toBoolean(val) {
  return ['true', true].includes(val)
}
const preview = ref({
  show: false,
  url: ''
})

// detectar imagem
function isImage(val) {
  try {
    const parsed = typeof val === 'string' ? JSON.parse(val) : val
    return parsed && parsed.url
  } catch {
    return false
  }
}

// obter URL
function getImageUrl(val) {
  try {
    const parsed = typeof val === 'string' ? JSON.parse(val) : val
    return parsed?.url || ''
  } catch {
    return ''
  }
}

// open preview
function openPreview(url) {
  preview.value.url = url
  preview.value.show = true
}

// ---------------- PROPS ----------------
const props = defineProps({
  app: { type: String, default:'' },
  model:  { type: String, default:'' },
  rows: { type: Array, default: () => [] },
  columns: { type: Array, default: () => [] },
  fields: { type: Array, default: () => [] },

  loading: { type: Boolean, default: false },
  pagination: { type: Object, required: true },

  actions: { type: Array, default: () => [] },

  schema: { type: Object, default: () => ({}) },
  config: { type: Object, default: () => ({}) },
  // optional per-row rule for the Edit action (e.g. only the author, within a window): row => boolean
  rowEditable: { type: Function, default: null },

  ignoreFields: { type: Array, default: () =>  ['id', 'created_at','updated_at', 'created_by', 'updated_by'] } 
})

const router = useRouter()

const showConfirm = ref(false)
const actionType = ref(null) // 'delete' | 'hard_delete'
const selectedRow = ref(null)

const search = ref('')
const ignoreSet = computed(() => new Set(props.ignoreFields))

// ---------------- EMITS ----------------
const emit = defineEmits([
  'request',
  'create',
  'pdf',
  'pdf_list',
  'edit',
  'delete',
  'filter',
  'refresh',
  'inline-patch',
  'run-action',
  'update:pagination',

  'objects', // criado por Metano
  'hard_delete',
  'restore',
  'search',
  'bulk', // { type: 'delete' | 'restore', rows } - the selected rows
])

// ---------------- LOCAL STATE (FIX V-MODEL) ----------------
const localPagination = ref({ ...props.pagination })

watch(
  () => props.pagination,
  val => {

    localPagination.value = {
      ...val
    }

  },
  {
    deep: true
  }
)



// ---------------- UI STATE ----------------
const visibleColumns = ref([])

// the writes the API accepts (schema.operations; absent = all): a read-only
// endpoint (e.g. StockItem) gets no Add / Edit / Delete / inline edit - an
// empty permission is never held (can())
const operations = computed(() => ({ create: true, update: true, delete: true, ...(props.schema?.operations || {}) }))

const permissions = computed(() => ({
  list: props.schema?.permissions?.list || `list_${props.model.toLowerCase()}`,
  view: props.schema?.permissions?.view || `view_${props.model.toLowerCase()}`,
  add: operations.value.create ? (props.schema?.permissions?.add || `add_${props.model.toLowerCase()}`) : '',
  change: operations.value.update ? (props.schema?.permissions?.change || `change_${props.model.toLowerCase()}`) : '',
  delete: operations.value.delete ? (props.schema?.permissions?.delete || `delete_${props.model.toLowerCase()}`) : '',
  restore: props.schema?.permissions?.restore || `restore_${props.model.toLowerCase()}`,
  hard_delete: props.schema?.permissions?.hard_delete || `hard_delete_${props.model.toLowerCase()}`,
  pdf: props.schema?.permissions?.pdf || `pdf_${props.model.toLowerCase()}`,
  pdf_list: props.schema?.permissions?.pdf_list || `pdf_list_${props.model.toLowerCase()}`,
  custom: props.schema?.permissions?.custom || {}
}))

const schemaUi = computed(() => ({
  ...DEFAULT_UI,
  ...(props.schema?.ui || {}),
  title: props.schema?.ui?.title || props.model,
  crud: props.schema?.ui?.crud ?? props.config?.crud ?? DEFAULT_UI.crud
}))

const schemaPdf = computed(() => ({
  ...DEFAULT_PDF,
  ...(props.schema?.pdf || {}),
  detail_permission: props.schema?.pdf?.detail_permission || permissions.value.pdf,
  list_permission: props.schema?.pdf?.list_permission || permissions.value.pdf_list
}))

const rowsPerPageOptions = computed(() =>
  props.schema?.pagination?.page_size_options || DEFAULT_PAGINATION.page_size_options
)

function can(permission) {
  if (!permission) return false
  return User.can(String(permission).toLowerCase())
}

function canAction(action) {
  return Boolean(action?.visible) && can(action?.permission)
}

const singularActions = computed(() =>
  (props.actions || []).filter(
    action => action.details === true || action.details === 'true'
  )
)

const geralActions = computed(() =>
  (props.actions || []).filter(
    action => action.details === false || action.details === 'false'
  )
)

// ---------------- SELECTION (bulk delete / restore) ----------------
// a checkbox on each row and "select all" in the actions header, next to
// the row menu; only when this profile may delete or restore here
const selectedIds = ref([])
const bulkEnabled = computed(() => Boolean(can(permissions.value.delete) || can(permissions.value.restore)))
const selectedRows = computed(() => (props.rows || []).filter(row => selectedIds.value.includes(row.id)))
const isSelected = row => selectedIds.value.includes(row.id)
function toggleRow (row) {
  selectedIds.value = isSelected(row)
    ? selectedIds.value.filter(id => id !== row.id)
    : [...selectedIds.value, row.id]
}
// all of this page (true), none (false) or some (null: indeterminate)
const pageSelection = computed(() => {
  const ids = (props.rows || []).map(row => row.id)
  const chosen = ids.filter(id => selectedIds.value.includes(id)).length
  if (!ids.length || !chosen) return false
  return chosen === ids.length ? true : null
})
function toggleAll () {
  selectedIds.value = pageSelection.value === true ? [] : (props.rows || []).map(row => row.id)
}
const bulkDeletable = computed(() => can(permissions.value.delete) ? selectedRows.value.filter(row => !isDeleted(row)) : [])
const bulkRestorable = computed(() => can(permissions.value.restore) ? selectedRows.value.filter(row => isDeleted(row)) : [])
function bulk (type) {
  const rows = type === 'restore' ? bulkRestorable.value : bulkDeletable.value
  if (rows.length) emit('bulk', { type, rows })
}
// a new page / reload / filter: keep only rows still listed
watch(() => props.rows, rows => {
  const ids = (rows || []).map(row => row.id)
  selectedIds.value = selectedIds.value.filter(id => ids.includes(id))
})

// the top bar
const canCreate = computed(() => Boolean(schemaUi.value.crud && can(permissions.value.add)))
const canPdfList = computed(() => Boolean(
  schemaPdf.value.enabled && schemaPdf.value.list && schemaUi.value.show_pdf_list && can(schemaPdf.value.list_permission)
))
const hasTopMenu = computed(() =>
  Boolean(canPdfList.value || schemaUi.value.show_columns || topActions.value.length || objectsInMenu.value || refreshInMenu.value)
)

const topActions = computed(() =>
  geralActions.value.filter(
    action =>
      action.visible &&
      can(action.permission) &&
      ['t', 'T'].includes(action.position)
  )
)



const objects = ref('alive')

const objectsOptions = [
  {
    label: '',
    value: 'alive',
    slot: 'alive',
    icon: 'check_circle'
  },
  {
    label: '',
    value: 'deleted',
    slot: 'deleted',
    icon: 'delete'
  },
  {
    label: '',
    value: 'all',
    slot: 'all',
    icon: 'list'
  }
]

const $q = useQuasar()

// phones: the active/deleted/all toggle and the reload button move into the
// "more" menu, so the top bar stays on one line
const compactBar = computed(() => $q.screen.lt.sm)
const showObjectsToggle = computed(() => can(permissions.value.restore))
const objectsInMenu = computed(() => compactBar.value && showObjectsToggle.value)
const refreshInMenu = computed(() => compactBar.value && Boolean(schemaUi.value.show_refresh))

function setObjects(value) {
  objects.value = value
  emit('objects', value)
}

// ---------------- COMPUTED ----------------
const filteredColumns = computed(() =>
  props.columns.filter(c => !ignoreSet.value.has(c.name))
)


const allColumns = computed(() =>
  filteredColumns.value.map(column => column.name)
)

const effectiveColumns = computed(() =>
  visibleColumns.value.length
    ? visibleColumns.value
    : allColumns.value
)

const allSelected = computed(() =>
  allColumns.value.length > 0 &&
  allColumns.value.every(
    column => visibleColumns.value.includes(column)
  )
)

const toggleColumn = (column) => {

  if (visibleColumns.value.includes(column)) {

    visibleColumns.value =
      visibleColumns.value.filter(
        item => item !== column
      )

  } else {

    visibleColumns.value = [
      ...visibleColumns.value,
      column
    ]

  }
}

const toggleAllColumns = () => {

  if (allSelected.value) {
    visibleColumns.value = []
  } else {
    visibleColumns.value = [
      ...allColumns.value
    ]
  }
}

function isDeleted(x) {

  return Boolean(x && x.deleted_at)
}

// The row's "Edit" item opens the edit route. It is a click handler (not a
// q-item :to) so the side button, which opens the edit dialog, never also
// navigates: that button stops the click, and the item only runs this.
function goToChange(row) {
  if (!props.config?.routes?.change) return
  router.push({ name: props.config.routes.change, params: { id: row?.id } })
}

function goToRoute(id) {
  if (!props.config?.routes?.view) return
  
  if (router.hasRoute(props.config?.routes?.view)) {
    router.push({
      name: props?.config.routes.view,
      params: { id }
    })
  } else {
    router.push({
      name: 'route_inexistente',
      params: { 'route': props?.config.routes?.view, 'id': id }
    })
  }

}


function rowClass(props) {
  return props.rowIndex % 2 === 0 ? 'row-even' : 'row-odd'
}

// ---------------- INLINE EDIT ----------------
function isEditable(name) {
  if (!can(permissions.value.change)) return false
  if (ignoreSet.value.has(name)) return false
  const f = props.fields.find(x => x.name === name)
  if (!f) return false
  if (f.ui?.isFile || f.ui?.isImage || f.ui?.isRelation) return false
  return true
}

// 🔥 TOGGLE STATE (NEW)
function toggleEstado(row) {
  if (!can(permissions.value.change)) return
  if (!isToggleState(row.state)) return
  const newValue = statusValue(row.state) === 'Active' ? 'Inactive' : 'Active'

  emit('inline-patch', {
    id: row.id,
    field: 'state',
    value: newValue
  })
}

// {field: reason} the serializer gives for a row (e.g. ProductSerializer:
// "A service has no stock."): that field cannot change on this row
function lockedReason(row, name) {
  const locked = row?.locked_fields
  return locked && typeof locked === 'object' ? locked[name] || '' : ''
}

function toggleBoolean(row, name) {
  if (!can(permissions.value.change)) return
  if (lockedReason(row, name)) return
  const newValue = !row[name]

  emit('inline-patch', {
    id: row.id,
    field: name,
    value: newValue
  })
}

// ---------------- REQUEST HANDLER ----------------

function onRequest(e) {
  localPagination.value = { ...e.pagination }
  emit( 'update:pagination',  {  ...e.pagination  } )
  emit('request', e)
}


function onPageChange(page) {

  localPagination.value = {
    ...localPagination.value,
    page
  }

  const request = {
    pagination: {
      ...localPagination.value
    }
  }

  emit(
    'update:pagination',
    {
      ...localPagination.value
    }
  )

  emit(
    'request',
    request
  )
}



watch(
  () => props.columns,
  async (columns) => {
    if (!columns) return
    visibleColumns.value = []
  },
  { immediate: true }
)

function confirmAction(type, row) {
  actionType.value = type
  selectedRow.value = row
  showConfirm.value = true
}

function getMethodColor(method) {
  switch ((method || '').toLowerCase()) {
    case 'get': return 'green'
    case 'post': return 'blue'
    case 'put': return 'orange'
    case 'delete': return 'red'
    default: return 'grey'
  }
}

const paginationLabel = (start, end, total) => {
  if (!total || total === 0) return tdc('No data')
  return `${start}-${end} ${tdc('of')} ${total}`
}


function runAction(action, row) {
  emit('run-action',  action, row )
}



async function executeAction({ type, row }) {

  if (!row?.id) return

  if (type === 'delete') {
    emit('delete', row)
  }

  if (type === 'hard_delete') {
    emit('hard_delete', row)
  }

  showConfirm.value = false
  selectedRow.value = null
  actionType.value = null
}














////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////


const relationSearch = ref({})

function getField(name) {
  return props.fields.find(f => f.name === name)
}



function isRelationOrChoice(name, value = null) {
  const field = getField(name)

  let parsed = value

  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value)
    } catch {
      // não é JSON - mantém o valor original em `parsed`
    }
  }

  return Boolean(
    field?.ui?.isRelation ||
    field?.relation ||
    field?.type === 'ManyToManyField' ||
    field?.type === 'ForeignKey' ||
    field?.type === 'OneToOneField' ||
    field?.choices?.length ||
    Array.isArray(parsed)
  )
}

function normalizeItems(value, fieldName) {
  const field = getField(fieldName)

  if (value === null || value === undefined || value === '') {
    return []
  }

  let parsed = value

  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value)
    } catch {
      parsed = value
    }
  }

  if (!Array.isArray(parsed)) {
    parsed = [parsed]
  }

  return parsed.map(item => {
    if (item && typeof item === 'object') {
      return {
        label:
          item.label ??
          item.name ??
          item.title ??
          item.value ??
          item.id ??
          '',
        value:
          item.value ??
          item.id ??
          item.label
      }
    }

    const choice = field?.choices?.find(
      ([value]) => String(value) === String(item)
    )

    return {
      label: choice?.[1] ?? item,
      value: item
    }
  })
}

function allItems(row, field) {
  return normalizeItems(
    row?.[field],
    field
  )
}

function firstItem(row, field) {
  return allItems(row, field)[0]
}

function remainingCount(row, field) {
  return Math.max(
    allItems(row, field).length - 1,
    0
  )
}

function searchKey(row, field) {
  return `${row?.id || 'row'}_${field}`
}

function getRelationSearch(row, field) {
  return relationSearch.value[
    searchKey(row, field)
  ] || ''
}

function setRelationSearch(row, field, value) {
  relationSearch.value = {
    ...relationSearch.value,
    [searchKey(row, field)]: value || ''
  }
}

function filteredItems(row, field) {
  const search = getRelationSearch(
    row,
    field
  )
    .trim()
    .toLowerCase()

  const items = allItems(
    row,
    field
  )

  if (!search) {
    return items
  }

  return items.filter(item =>
    String(item.label || '')
      .toLowerCase()
      .includes(search)
  )
}

////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////
</script>

<template>

  <s-confirm-delete
    v-model="showConfirm"
    :type="actionType"
    :row="selectedRow"
    id="nid"
    label="person"
    @confirm="executeAction"
  />


  <q-table
    class="auto-table-root"
    square
    bordered
    :rows="rows"
    :columns="filteredColumns"
    :loading="loading"
    v-model:pagination="localPagination"
    :visible-columns="effectiveColumns"
    :dense="schemaUi.dense"
    row-key="id"
    :row-class="rowClass"

    @request="onRequest"

    :rows-per-page-options="rowsPerPageOptions" 

    :no-data-label="tdc('No data')"
    :rows-per-page-label="tdc('Records per page:')"
    :pagination-label="paginationLabel"
    :loading-label="tdc('Loading...')"
  >

    <!-- ==========================================
         TOP BAR
    =========================================== -->

    <template #top>

      <!-- the title on its own row (centred on phones); then, on one line: the
           search, the "more" menu, active/deleted/all (only with the restore
           permission on this model) and reload, and New on the right -->
      <div class="auto-table-top row items-center full-width q-col-gutter-sm" data-test="auto-table-top">

        <div class="col-12 text-h5 text-weight-bold text-primary ellipsis" :class="{ 'text-center': compactBar }">
          {{ tdc(schemaUi.title) }}
        </div>

        <div class="col-12 row items-center no-wrap q-gutter-x-xs">

          <!-- NEW: the add page when the model has one, else the dialog -->
          <!-- with a route: a group of native buttons; the main one opens the page, the icon one opens the dialog -->
          <q-btn-group v-if="canCreate && props.config?.routes?.add" unelevated data-test="auto-table-add-group">
            <q-btn
              color="primary" icon="add" no-caps
              data-test="auto-table-add"
              :to="{ name: props.config.routes.add }"
            >
              <!-- the text hides on small screens (gt-xs): the icon and the tooltip remain -->
              <span class="gt-xs q-ml-xs">{{ tdc('New') }}</span>
              <q-tooltip>{{ tdc('Add a new record') }}</q-tooltip>
            </q-btn>
            <q-btn
              color="primary" icon="open_in_new"
              data-test="auto-table-add-dialog"
              @click="emit('create')"
            >
              <q-tooltip>{{ tdc('Add in a dialog') }}</q-tooltip>
            </q-btn>
          </q-btn-group>

          <!-- without a route: one button that opens the dialog -->
          <s-btn
            v-else-if="canCreate"
            color="primary" unelevated icon="add"
            :label="tdc('New')"
            data-test="auto-table-add"
            @click="emit('create')"
          >
            <s-tooltip>{{ tdc('Add a new record') }}</s-tooltip>
          </s-btn>

          <q-space />




          <!-- ACTIVE / DELETED / ALL (wide screens; phones: in "more") -->
          <q-btn-toggle
            v-if="!compactBar && showObjectsToggle"
            v-model="objects"
            dense no-caps unelevated
            toggle-color="primary"
            color="grey-3"
            text-color="grey-8"
            :options="objectsOptions"
            data-test="auto-table-objects"
            @update:model-value="val => emit('objects', val)"
          >
            <template #alive><s-tooltip>{{ tdc('Show active') }}</s-tooltip></template>
            <template #deleted><s-tooltip>{{ tdc('Show deleted') }}</s-tooltip></template>
            <template #all><s-tooltip>{{ tdc('Show all') }}</s-tooltip></template>
          </q-btn-toggle>

          <!-- RELOAD (wide screens; phones: in "more") -->
          <s-btn v-if="!compactBar && schemaUi.show_refresh" dense flat round icon="refresh" data-test="auto-table-refresh" @click="emit('refresh')">
            <s-tooltip>{{ tdc('Reload data') }}</s-tooltip>
          </s-btn>

          <s-btn v-if="hasTopMenu" dense flat round icon="more_vert" data-test="auto-table-more">
            <s-tooltip>{{ tdc('More actions') }}</s-tooltip>
            <q-menu>
              <q-list dense style="min-width: 220px">

                <q-item v-if="canPdfList" v-close-popup clickable data-test="auto-table-pdf-list" @click="emit('pdf_list')">
                  <q-item-section avatar><q-icon name="picture_as_pdf" color="red-7" /></q-item-section>
                  <q-item-section>{{ tdc('Download data list as PDF') }}</q-item-section>
                </q-item>

                <!-- visible columns: a sub-menu -->
                <q-item v-if="schemaUi.show_columns" clickable data-test="auto-table-columns">
                  <q-item-section avatar><q-icon name="view_column" color="grey-8" /></q-item-section>
                  <q-item-section>{{ tdc('Visible columns') }}</q-item-section>
                  <q-item-section side><q-icon name="chevron_right" /></q-item-section>
                  <!-- opens below the item; it may overlap the content when there is no room -->
                  <q-menu anchor="bottom start" self="top start">
                    <q-list dense style="min-width: 200px">
                      <q-item clickable @click="toggleAllColumns">
                        <q-item-section avatar>
                          <q-checkbox :model-value="allSelected" @update:model-value="toggleAllColumns" />
                        </q-item-section>
                        <q-item-section>{{ tdc('All') }}</q-item-section>
                      </q-item>
                      <q-separator />
                      <q-item v-for="column in filteredColumns" :key="column.name" clickable @click="toggleColumn(column.name)">
                        <q-item-section avatar>
                          <q-checkbox :model-value="visibleColumns.includes(column.name)" @update:model-value="toggleColumn(column.name)" />
                        </q-item-section>
                        <q-item-section>{{ tdc(column.label || column.name) }}</q-item-section>
                      </q-item>
                    </q-list>
                  </q-menu>
                </q-item>

                <!-- phones: the toggle and the reload, which are beside the button on wide screens -->
                <template v-if="objectsInMenu || refreshInMenu">
                  <q-separator />
                  <q-item
                    v-for="option in objectsInMenu ? objectsOptions : []"
                    :key="option.value"
                    v-close-popup clickable
                    :active="objects === option.value"
                    data-test="auto-table-objects-menu"
                    @click="setObjects(option.value)"
                  >
                    <q-item-section avatar><q-icon :name="option.icon" /></q-item-section>
                    <q-item-section>{{ tdc(option.value === 'alive' ? 'Show active' : option.value === 'deleted' ? 'Show deleted' : 'Show all') }}</q-item-section>
                  </q-item>
                  <q-item v-if="refreshInMenu" v-close-popup clickable data-test="auto-table-refresh-menu" @click="emit('refresh')">
                    <q-item-section avatar><q-icon name="refresh" /></q-item-section>
                    <q-item-section>{{ tdc('Reload data') }}</q-item-section>
                  </q-item>
                </template>

                <template v-if="topActions.length">
                  <q-separator />
                  <q-item
                    v-for="a in topActions"
                    :key="a.action || a.endpoint || a.url"
                    v-close-popup clickable
                    @click="runAction(a, [])"
                  >
                    <q-item-section v-if="a.icon" avatar>
                      <q-icon :name="a.icon" :color="getMethodColor(a.method)" />
                    </q-item-section>
                    <q-item-section>{{ tdc(a.label || a.action) }}</q-item-section>
                    <s-tooltip v-if="a.tooltip">{{ tdc(a.tooltip) }}</s-tooltip>
                  </q-item>
                </template>

              </q-list>
            </q-menu>
          </s-btn>

          <!-- SEARCH (the filters button inside) -->
          <s-input
            v-if="schemaUi.show_search"
            v-model="search"
            dense outlined hide-bottom-space
            class="auto-table-search"
            :label="tdc('Search')"
            data-test="auto-table-search"
            @keyup.enter="emit('search', search)"
          >
            <template #prepend>
              <s-btn v-if="schemaUi.show_filters" dense flat round icon="filter_list" @click="emit('filter')">
                <s-tooltip>{{ tdc('Show filters') }}</s-tooltip>
              </s-btn>
            </template>
            <template #append>
              <q-icon name="search" class="cursor-pointer" @click="emit('search', search)" />
            </template>
          </s-input>
        </div>
      </div>

    </template>


    <!-- ==========================================
         HEADERS
    =========================================== -->

    <template #header-cell="props">

      <q-th
        :props="props"
        :class="{
          'text-left text-secondary':
            props.col.field === '__lactions',

          'text-right text-secondary':
            props.col.field === '__ractions'
        }"
      >
        <!-- both sides: select all on this page (its checkbox lines up with the rows') and the actions on the selected records; the right side mirrors the left -->
        <div
          v-if="props.col.field === '__lactions' || props.col.field === '__ractions'"
          class="auto-table-side"
          :class="{ 'auto-table-side--right': props.col.field === '__ractions' }"
        >
        <q-checkbox
          dense
          class="auto-table-slot"
          :disable="!bulkEnabled"
          :model-value="pageSelection"
          :data-test="props.col.field === '__lactions' ? 'auto-table-select-all' : 'auto-table-select-all-right'"
          @update:model-value="toggleAll"
        >
          <s-tooltip>{{ tdc('Select all on this page') }}</s-tooltip>
        </q-checkbox>
        <s-btn
          dense outline icon="checklist" color="secondary"
          class="auto-table-bulk"
          :disable="!bulkEnabled || !selectedRows.length"
          :data-test="props.col.field === '__lactions' ? 'auto-table-bulk' : 'auto-table-bulk-right'"
        >
          <q-badge v-if="selectedRows.length" floating color="primary" data-test="auto-table-bulk-count">{{ selectedRows.length }}</q-badge>
          <s-tooltip>{{ tdc('Actions on the selected records') }}</s-tooltip>
          <q-menu auto-close>
            <q-list dense style="min-width: 200px">
              <q-item v-if="bulkDeletable.length" clickable data-test="auto-table-bulk-delete" @click="bulk('delete')">
                <q-item-section avatar><q-icon name="delete" color="negative" /></q-item-section>
                <q-item-section>{{ tdc('Delete selected') }} ({{ bulkDeletable.length }})</q-item-section>
              </q-item>
              <q-item v-if="bulkRestorable.length" clickable data-test="auto-table-bulk-restore" @click="bulk('restore')">
                <q-item-section avatar><q-icon name="restore" color="positive" /></q-item-section>
                <q-item-section>{{ tdc('Restore selected') }} ({{ bulkRestorable.length }})</q-item-section>
              </q-item>
              <q-separator v-if="bulkDeletable.length || bulkRestorable.length" />
              <q-item clickable data-test="auto-table-bulk-clear" @click="selectedIds = []">
                <q-item-section avatar><q-icon name="deselect" color="grey-7" /></q-item-section>
                <q-item-section>{{ tdc('Clear the selection') }}</q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </s-btn>
        </div>
        <template v-else>{{ tdc(props.col.label) }}</template>
      </q-th>

    </template>


    <!-- ==========================================
         ACTIONS
    =========================================== -->

    <template #body-cell-__actions="slotRow">

      <q-td :props="slotRow">
        <template v-if="slotRow.col.field === '__lactions'">
          <div class="auto-table-side">
          <q-checkbox
            dense
            class="auto-table-slot"
            :disable="!bulkEnabled"
            :model-value="isSelected(slotRow.row)"
            data-test="auto-table-select-row"
            @update:model-value="toggleRow(slotRow.row)"
          />
          <s-btn
            dense
            outline
            icon="more_vert"
            color="secondary"
            
          >

            <q-menu auto-close>

              <q-list
                dense
                style="min-width: 180px"
              >

                

                <!-- =====================================
                    PDF
                ====================================== -->

                <q-item
                  v-if="
                    schemaPdf.enabled &&
                    schemaPdf.detail &&
                    schemaUi.show_pdf &&
                    can(schemaPdf.detail_permission) &&
                    !isDeleted(slotRow.row)
                  "
                  clickable
                  @click="emit('pdf', slotRow.row)"
                >

                  <q-item-section avatar>

                    <q-icon
                      :name="actionStore.getAction('pdf').icon"
                      :color="actionStore.getAction('pdf').color"
                    />

                  </q-item-section>

                  <q-item-section>
                    {{ tdc(actionStore.getAction('pdf').label) }}
                  </q-item-section>

                  <s-tooltip>
                    {{ tdc(actionStore.getAction('pdf').label) }}
                  </s-tooltip>

                </q-item>


                <!-- =====================================
                    EDIT
                ====================================== -->

                <q-item
                  v-if="
                    can(permissions.change) &&
                    !isDeleted(slotRow.row) &&
                    (!rowEditable || rowEditable(slotRow.row))
                  "
                  clickable
                  @click="goToChange(slotRow.row)"
                >

                  <q-item-section
                    avatar
                    
                    
                  >

                    <q-icon
                      :name="actionStore.getAction('edit').icon"
                      :color="actionStore.getAction('edit').color"
                    />

                  </q-item-section>

                  <q-item-section
                    
                  >
                    {{ tdc(actionStore.getAction('edit').label) }}
                  </q-item-section>


                  <q-item-section
                    side
                    v-if="props.config?.routes?.change"
                  >

                    <s-btn
                      flat
                      size="sm"
                      icon="open_in_new"

                      @click.stop="emit('edit',slotRow.row)"
                    />

                  </q-item-section>


                  <s-tooltip>
                    {{ tdc(actionStore.getAction('edit').label) }}
                  </s-tooltip>

                </q-item>


                <!-- =====================================
                    DELETE
                ====================================== -->

                <q-item
                  v-if="
                    can(permissions.delete) &&
                    !isDeleted(slotRow.row)
                  "
                  clickable
                  @click="confirmAction('delete', slotRow.row)"
                >

                  <q-item-section avatar>

                    <q-icon
                      :name="actionStore.getAction('delete').icon"
                      :color="actionStore.getAction('delete').color"
                    />

                  </q-item-section>

                  <q-item-section>
                    {{ tdc(actionStore.getAction('delete').label) }}
                  </q-item-section>

                  <s-tooltip>
                    {{ tdc(actionStore.getAction('delete').label) }}
                  </s-tooltip>

                </q-item>


                <!-- =====================================
                    HARD DELETE
                ====================================== -->

                <q-item
                  v-if="
                    can(permissions.hard_delete) &&
                    isDeleted(slotRow.row)
                  "
                  clickable
                  @click="confirmAction('hard_delete', slotRow.row)"
                >

                  <q-item-section avatar>
                    <q-icon
                      name="delete_forever"
                      color="red"
                    />
                  </q-item-section>

                  <q-item-section>
                    {{ tdc('Delete permanently') }}
                  </q-item-section>

                  <s-tooltip>
                    {{ tdc('Delete permanently') }}
                  </s-tooltip>

                </q-item>


                <!-- =====================================
                    RESTORE
                ====================================== -->

                <q-item
                  v-if="
                    can(permissions.restore) &&
                    isDeleted(slotRow.row)
                  "
                  clickable
                  @click="emit('restore', slotRow.row)"
                >

                  <q-item-section avatar>

                    <q-icon
                      name="restore"
                      color="green"
                    />

                  </q-item-section>

                  <q-item-section>
                    {{ tdc('Restore') }}
                  </q-item-section>

                  <s-tooltip>
                    {{ tdc('Restore') }}
                  </s-tooltip>

                </q-item>


                <q-separator
                  v-if="singularActions.length"
                />


                <q-item
                  v-for="a in singularActions"
                  :key="a.action || a.endpoint || a.url"
                  clickable
                  v-show="
                    canAction(a) &&
                    (['m', 'M'].includes(a.position) || (compactBar && ['l', 'L', 'r', 'R', 'b', 'B'].includes(a.position))) &&
                    !isDeleted(slotRow.row)
                  "
                  @click="runAction(a, slotRow.row)"
                >

                  <q-item-section
                    avatar
                    v-if="a.icon"
                  >

                    <q-icon
                      :name="a.icon"
                      :color="getMethodColor(a.method)"
                    />

                  </q-item-section>

                  <q-item-section>
                    {{ tdc(a.label || a.action) }}
                  </q-item-section>

                  <s-tooltip>
                    {{ tdc(a.tooltip || a.label || a.action) }}
                  </s-tooltip>

                </q-item>

              </q-list>

            </q-menu>


            <s-tooltip>
              {{ tdc('Click to see more options') }}
            </s-tooltip>

          </s-btn>

          
          <s-btn
            v-for="a in singularActions"
            :key="a.action || a.endpoint || a.url"
            v-show="
              canAction(a) &&
              ['l', 'L', 'r', 'R', 'b', 'B'].includes(a.position) && !compactBar &&
              !isDeleted(slotRow.row)
            "
            dense
            flat
            :color="getMethodColor(a.method)"
            :icon="a.icon"
            @click="runAction(a, slotRow.row)"
          >
            <s-tooltip v-show="a.tooltip">
              {{ tdc(a.tooltip)+ " left" }}
            </s-tooltip>
          </s-btn>
          </div>
        </template>


        <template v-if="slotRow.col.field === '__ractions'">
          <div class="auto-table-side auto-table-side--end">
          <s-btn
            dense
            flat
            v-for="a in singularActions"
            :key="a.action || a.endpoint || a.url"
            v-show="
              canAction(a) &&
              ['l', 'L', 'r', 'R', 'b', 'B'].includes(a.position) && !compactBar &&
              !isDeleted(slotRow.row) &&
              slotRow.col.field == '__ractions'
            "
            @click="runAction(a, slotRow.row)"
            :color="getMethodColor(a.method)"
            :icon="a.icon"
          >

            <s-tooltip v-show="a.tooltip">
              {{ tdc(a.tooltip) || '.' }}
            </s-tooltip>

          </s-btn>

          <s-btn
            dense
            outline
            icon="more_vert"
            color="secondary"
            
          >

            <q-menu auto-close>

              <q-list
                dense
                style="min-width: 180px"
              >

                

                <!-- =====================================
                    PDF
                ====================================== -->

                <q-item
                  v-if="
                    schemaPdf.enabled &&
                    schemaPdf.detail &&
                    schemaUi.show_pdf &&
                    can(schemaPdf.detail_permission) &&
                    !isDeleted(slotRow.row)
                  "
                  clickable
                  @click="emit('pdf', slotRow.row)"
                >

                  <q-item-section avatar>

                    <q-icon
                      :name="actionStore.getAction('pdf').icon"
                      :color="actionStore.getAction('pdf').color"
                    />

                  </q-item-section>

                  <q-item-section>
                    {{ tdc(actionStore.getAction('pdf').label) }}
                  </q-item-section>

                  <s-tooltip>
                    {{ tdc(actionStore.getAction('pdf').label) }}
                  </s-tooltip>

                </q-item>


                <!-- =====================================
                    EDIT
                ====================================== -->

                <q-item
                  v-if="
                    can(permissions.change) &&
                    !isDeleted(slotRow.row) &&
                    (!rowEditable || rowEditable(slotRow.row))
                  "
                  clickable
                  @click="goToChange(slotRow.row)"
                >

                  <q-item-section
                    avatar
                    
                    
                  >

                    <q-icon
                      :name="actionStore.getAction('edit').icon"
                      :color="actionStore.getAction('edit').color"
                    />

                  </q-item-section>

                  <q-item-section
                    
                  >
                    {{ tdc(actionStore.getAction('edit').label) }}
                  </q-item-section>


                  <q-item-section
                    side
                    v-if="props.config?.routes?.change"
                  >

                    <s-btn
                      flat
                      size="sm"
                      icon="open_in_new"

                      @click.stop="emit('edit',slotRow.row)"
                    />

                  </q-item-section>


                  <s-tooltip>
                    {{ tdc(actionStore.getAction('edit').label) }}
                  </s-tooltip>

                </q-item>


                <!-- =====================================
                    DELETE
                ====================================== -->

                <q-item
                  v-if="
                    can(permissions.delete) &&
                    !isDeleted(slotRow.row)
                  "
                  clickable
                  @click="confirmAction('delete', slotRow.row)"
                >

                  <q-item-section avatar>

                    <q-icon
                      :name="actionStore.getAction('delete').icon"
                      :color="actionStore.getAction('delete').color"
                    />

                  </q-item-section>

                  <q-item-section>
                    {{ tdc(actionStore.getAction('delete').label) }}
                  </q-item-section>

                  <s-tooltip>
                    {{ tdc(actionStore.getAction('delete').label) }}
                  </s-tooltip>

                </q-item>


                <!-- =====================================
                    HARD DELETE
                ====================================== -->

                <q-item
                  v-if="
                    can(permissions.hard_delete) &&
                    isDeleted(slotRow.row)
                  "
                  clickable
                  @click="confirmAction('hard_delete', slotRow.row)"
                >

                  <q-item-section avatar>
                    <q-icon
                      name="delete_forever"
                      color="red"
                    />
                  </q-item-section>

                  <q-item-section>
                    {{ tdc('Delete permanently') }}
                  </q-item-section>

                  <s-tooltip>
                    {{ tdc('Delete permanently') }}
                  </s-tooltip>

                </q-item>


                <!-- =====================================
                    RESTORE
                ====================================== -->

                <q-item
                  v-if="
                    can(permissions.restore) &&
                    isDeleted(slotRow.row)
                  "
                  clickable
                  @click="emit('restore', slotRow.row)"
                >

                  <q-item-section avatar>

                    <q-icon
                      name="restore"
                      color="green"
                    />

                  </q-item-section>

                  <q-item-section>
                    {{ tdc('Restore') }}
                  </q-item-section>

                  <s-tooltip>
                    {{ tdc('Restore') }}
                  </s-tooltip>

                </q-item>


                <q-separator
                  v-if="singularActions.length"
                />


                <q-item
                  v-for="a in singularActions"
                  :key="a.action || a.endpoint || a.url"
                  clickable
                  v-show="
                    canAction(a) &&
                    (['m', 'M'].includes(a.position) || (compactBar && ['l', 'L', 'r', 'R', 'b', 'B'].includes(a.position))) &&
                    !isDeleted(slotRow.row)
                  "
                  @click="runAction(a, slotRow.row)"
                >

                  <q-item-section
                    avatar
                    v-if="a.icon"
                  >

                    <q-icon
                      :name="a.icon"
                      :color="getMethodColor(a.method)"
                    />

                  </q-item-section>

                  <q-item-section>
                    {{ tdc(a.label || a.action) }}
                  </q-item-section>

                  <s-tooltip>
                    {{ tdc(a.tooltip || a.label || a.action) }}
                  </s-tooltip>

                </q-item>

              </q-list>

            </q-menu>


            <s-tooltip>
              {{ tdc('Click to see more options') }}
            </s-tooltip>

          </s-btn>
          <q-checkbox
            dense
            class="auto-table-slot"
            :disable="!bulkEnabled"
            :model-value="isSelected(slotRow.row)"
            data-test="auto-table-select-row-right"
            @update:model-value="toggleRow(slotRow.row)"
          />
          </div>
        </template>
      </q-td>

    </template>


    <!-- ==========================================
         INLINE EDIT
    =========================================== -->

    <template #body-cell="props">

      <q-td :props="props">


        <!-- ID -->

        <template v-if="props.col.name === 'id'">

          <s-btn
            dense
            flat
            color="primary"
            icon="visibility"
            @click="() => goToRoute(props.row.id)"
          >

            <s-tooltip>
              {{ props.row.id }}
            </s-tooltip>

          </s-btn>

        </template>

        <!-- COLOUR (#hex): swatch + code, click to change -->
        <template v-else-if="isHexColor(props.value)">
          <ColorCell
            :value="props.value"
            :can-edit="can(permissions.change) && !lockedReason(props.row, props.col.name)"
            @change="v => emit('inline-patch', { id: props.row.id, field: props.col.name, value: v })"
          />
        </template>

        <!-- PHONE (E.164): flag + number, click to change with the country -->
        <template v-else-if="isE164(props.value)">
          <PhoneCell
            :value="props.value"
            :can-edit="can(permissions.change) && !lockedReason(props.row, props.col.name)"
            @change="v => emit('inline-patch', { id: props.row.id, field: props.col.name, value: v })"
          />
        </template>

        <!-- FILE: the shared preview (every kind), click to open it -->
        <template v-else-if="isFileValue(props.value)">
          <FileCell :value="props.value" />
        </template>

        <!-- STATUS -->
        <template v-else-if="statusItem(props.row, props.col.name)">
          <q-badge
            :color="statusColor(props.row[props.col.name])"
            :label="tdc(String(statusItem(props.row, props.col.name)?.label ?? ''))"
          />
        </template>

        <!-- RELATION / CHOICE / MANY TO MANY -->
        <template
          v-else-if="
            isRelationOrChoice(
              props.col.name,
              props.value
            ) &&
            allItems(
              props.row,
              props.col.name
            ).length
          "
        >
          <div class="row items-center no-wrap q-gutter-xs">

            <span
              class="ellipsis"
              style="max-width:180px"
            >
              {{
                tdc(
                  String(
                    firstItem(
                      props.row,
                      props.col.name
                    )?.label ?? ''
                  )
                )
              }}
            </span>

            <s-btn
              v-if="
                remainingCount(
                  props.row,
                  props.col.name
                ) > 0
              "
              dense
              flat
              size="sm"
              color="primary"
              :label="
                `+${
                  remainingCount(
                    props.row,
                    props.col.name
                  )
                }`
              "
            >
              <q-menu>
                <q-card style="min-width:300px;max-width:420px">

                  <q-card-section class="q-pa-sm">
                    <q-input
                      dense
                      outlined
                      clearable
                      autofocus
                      debounce="200"
                      :model-value="
                        getRelationSearch(
                          props.row,
                          props.col.name
                        )
                      "
                      :label="tdc('Search')"
                      @update:model-value="
                        value =>
                          setRelationSearch(
                            props.row,
                            props.col.name,
                            value
                          )
                      "
                    >
                      <template #prepend>
                        <q-icon name="search" />
                      </template>
                    </q-input>
                  </q-card-section>

                  <q-separator />

                  <q-list
                    dense
                    style="max-height:300px;overflow-y:auto"
                  >
                    <q-item
                      v-for="(item, index) in filteredItems(
                        props.row,
                        props.col.name
                      )"
                      :key="item.value ?? index"
                    >
                      <q-item-section>
                        {{ tdc(String(item.label)) }}
                      </q-item-section>
                    </q-item>

                    <q-item
                      v-if="
                        !filteredItems(
                          props.row,
                          props.col.name
                        ).length
                      "
                    >
                      <q-item-section class="text-grey text-center">
                        {{ tdc('No results') }}
                      </q-item-section>
                    </q-item>
                  </q-list>

                </q-card>
              </q-menu>
            </s-btn>

          </div>
        </template>


        <!-- IMAGE -->

        <template v-else-if="isImage(props.value)">

          <img
            :src="getImageUrl(props.value)"
            style="
              width:40px;
              height:40px;
              object-fit:cover;
              border-radius:2px;
              cursor:pointer
            "
            @click="openPreview(getImageUrl(props.value))"
          />


          <q-dialog v-model="preview.show">
            <s-modal-card :title="tdc('Preview')" icon="image" width="auto" flush>
              <div class="text-center"><img
                :src="preview.url"
                style="
                  display:block;
                  max-width:100%;
                  max-height:80vh
                "
              /></div>
            </s-modal-card>
          </q-dialog>

        </template>


        <!-- BOOLEAN -->

        <template v-else-if="isBoolean(props.value)">

          <!-- a disabled button gets no hover: the reason sits on its wrapper -->
          <span class="inline-block">
            <s-btn
              dense
              size="sm"
              :color="
                toBoolean(props.value)
                  ? 'positive'
                  : 'negative'
              "
              :label="
                toBoolean(props.value)
                  ? tdc('Yes')
                  : tdc('No')
              "
              :disable="Boolean(lockedReason(props.row, props.col.name))"
              :data-test="`cell-bool-${props.col.name}`"
              @click="
                () => toggleBoolean(
                  props.row,
                  props.col.name
                )
              "
            />
            <s-tooltip v-if="lockedReason(props.row, props.col.name)">{{ lockedReason(props.row, props.col.name) }}</s-tooltip>
          </span>

        </template>


        <!-- STATE -->

        <!--
          The schema lists 'state' whenever the MODEL has that field,
          but a serializer can legitimately leave it out of its own
          Meta.fields (e.g. UserSerializer - state is neither read nor
          writable there) - props.row.state is then undefined even
          though this column exists, and toggleEstado()'s PATCH would
          be a silent no-op anyway since the serializer ignores it.
          Fall back to a plain, non-interactive label instead of a
          toggle button that can't actually do anything.
        -->
        <!--
          The colour comes from utils/status.js (Active positive, Inactive
          negative, every other value its own tone). Only the TimeModel pair
          Active/Inactive toggles; any other state value is shown, not flipped.
        -->
        <template v-else-if="props.col.name === 'state' && props.row.state">

          <s-btn
            v-if="isToggleState(props.row.state)"
            dense
            size="sm"
            :color="statusColor(props.row.state)"
            :label="tdc(statusValue(props.row.state))"
            data-test="state-toggle"
            @click="() => toggleEstado(props.row)"
          >

            <s-tooltip>
              {{
                tdc(
                  statusValue(props.row.state) === 'Active'
                    ? 'Deactivate'
                    : 'Activate'
                )
              }}
            </s-tooltip>

          </s-btn>

          <q-badge
            v-else
            :color="statusColor(props.row.state)"
            :label="tdc(stateLabel(props.row.state))"
            data-test="state-badge"
          />

        </template>

        <template v-else-if="props.col.name === 'state'">
          <span class="text-grey-6">—</span>
        </template>


        <!-- EDITABLE FIELD -->

        <template
          v-else-if="
            props.col.name !== '__actions' &&
            isEditable(props.col.name) &&
            (!rowEditable || rowEditable(props.row))
          "
        >

          <q-popup-edit
            :model-value="props.value"
            auto-save
            v-slot="scope"
            @save="
              val => emit(
                'inline-patch',
                {
                  id: props.row.id,
                  field: props.col.field,
                  value: val
                }
              )
            "
          >

            <s-input
              v-model="scope.value"
              dense
              autofocus
            />

          </q-popup-edit>

          <span class="cursor-pointer">
            {{ shownValue(props.col, props.value) }}
          </span>

        </template>


        <!-- DEFAULT -->

        <!-- REFERENCE ({id, value, label}): its label, never raw JSON -->
        <template v-else-if="isReferenceValue(props.value)">
          <span data-test="cell-reference">{{ props.value.label }}</span>
        </template>

        <!-- JSON: a preview, click to edit in the JSON editor -->
        <template v-else-if="isJsonValue(props.value)">
          <JsonCell
            :value="props.value"
            :can-edit="can(permissions.change) && !lockedReason(props.row, props.col.name)"
            @change="v => emit('inline-patch', { id: props.row.id, field: props.col.name, value: v })"
          />
        </template>

        <!-- RICH TEXT (HTML): its text, click to edit in the editor -->
        <template v-else-if="isHtmlValue(props.value)">
          <EditorCell
            :value="props.value"
            :can-edit="can(permissions.change) && !lockedReason(props.row, props.col.name)"
            @change="v => emit('inline-patch', { id: props.row.id, field: props.col.name, value: v })"
          />
        </template>

        <template v-else>

          <label v-if="isDateColumn(props.col.name, props.value)" class="insize">{{ ds(props.value) }}</label>
          <label v-else class="insize" v-html="resolveValue(props.value, props.col)"></label>

        </template>

      </q-td>

    </template>


    <!-- ==========================================
         PAGINATION
    =========================================== -->

    <template #pagination="scope">

      <q-pagination
        v-model="scope.pagination.page"
        :max="scope.pagesNumber"
        :max-pages="5"

        color="primary"
        active-color="primary"
        active-text-color="white"

        direction-links
        boundary-links

        @update:model-value="onPageChange"
      />

    </template>

  </q-table>

</template>

<style>

.row-even1 {
  background-color: var(--q-primary);
  opacity: 0.2;
}

.row-even {
  background-color: color-mix(in srgb, var(--q-primary) 10%, white);
}

.row-odd {
  background-color: #cdcdcd;
}

.row-even:hover,
.row-odd:hover {
  background-color: var(--q-primary);
  opacity: 0.1;
}

/* the "Records per page" label takes the dynamic primary colour, like its select */
.auto-table-root .q-table__bottom .q-table__control > .q-table__bottom-item:first-child {
  color: var(--q-primary);
  font-weight: 700;
}

/* phones: the pagination of the table sits centred under the rows */
@media (max-width: 599.98px) {
  .auto-table-root .q-table__bottom {
    flex-wrap: wrap;
    justify-content: center;
    row-gap: 4px;
  }

  /* the flexible spacer would push the rows-per-page control to the left when the bar wraps */
  .auto-table-root .q-table__bottom .q-table__separator {
    display: none;
  }

  .auto-table-root .q-table__bottom .q-table__control {
    width: 100%;
    justify-content: center;
  }
}

/* both action columns: checkbox and buttons in one row; the right side is reversed so its checkbox sits at the outer edge, like the left */
.auto-table-side {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  /* same spacing between checkbox and buttons in the header and on every row */
  gap: 1px;
}

.auto-table-side--right {
  flex-direction: row-reverse;
  justify-content: flex-start;
}

/* right row: dynamic buttons, then the dropdown, then the checkbox at the outer edge */
.auto-table-side--end {
  flex-direction: row;
  justify-content: flex-end;
}

/* the checkboxes of the actions column (header and rows) share one fixed slot, so they line up */
.auto-table-slot {
  flex: 0 0 40px;
  width: 40px;
  justify-content: center;
}

/* the search sits at the right of the top bar with a fixed width, so it lines up */
.auto-table-search {
  width: 260px;
  max-width: 100%;
}

</style>
