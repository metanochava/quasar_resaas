<template>
  <q-page class="q-pa-md">
    <s-page-title :title="language ? language.name : tdc('Translations')" />

    <div class="row items-center q-gutter-sm q-mb-md">
      <q-input v-model="search" dense outlined clearable class="col-grow" :placeholder="tdc('Search')">
        <template #prepend><q-icon name="search" /></template>
      </q-input>

      <s-btn dense outlined icon="upload_file" :disable="!canChange" @click="openImport">
        <s-tooltip>{{ tdc('Import a file (JSON or CSV) with the translations') }}</s-tooltip>
        <span class="q-ml-xs">{{ tdc('Import') }}</span>
      </s-btn>
      <s-btn dense flat icon="arrow_back" :to="{ name: 'list_language' }">
        <s-tooltip>{{ tdc('Back to the languages') }}</s-tooltip>
      </s-btn>
    </div>

    <q-table
      flat bordered dense
      :rows="filteredRows"
      :columns="columns"
      row-key="key"
      :loading="loading"
      :pagination="{ rowsPerPage: 50 }"
      :no-data-label="tdc('No keys')"
    >
      <template #body-cell-source="props">
        <q-td :props="props">
          <q-chip dense :color="props.row.source === 'database' ? 'primary' : 'grey-5'" text-color="white">
            {{ props.row.source === 'database' ? tdc('Database') : tdc('Module') }}
          </q-chip>
        </q-td>
      </template>

      <template #body-cell-translation="props">
        <q-td :props="props" style="min-width: 320px">
          <q-input
            v-model="edits[props.row.key]"
            dense outlined
            :disable="!canChange"
            @keyup.enter="save(props.row)"
          />
        </q-td>
      </template>

      <template #body-cell-actions="props">
        <q-td :props="props" class="text-right">
          <s-btn
            v-if="canChange"
            dense flat round icon="save"
            :disable="!isChanged(props.row)"
            @click="save(props.row)"
          >
            <s-tooltip>{{ tdc('Save this translation') }}</s-tooltip>
          </s-btn>
        </q-td>
      </template>
    </q-table>

    <input ref="fileInput" type="file" accept=".json,.csv" class="hidden" @change="importFile" />
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useQuasar } from 'quasar'
import { HTTPAuth, url } from '../../services/api'
import { tdc } from '../../services/translation'
import { useUserStore } from '../../stores/UserStore'

const route = useRoute()
const $q = useQuasar()
const User = useUserStore()

const language = ref(null)
const rows = ref([])
const edits = ref({})
const search = ref('')
const loading = ref(false)
const fileInput = ref(null)

// the page is Root-only (saas/profiles.py): the backend checks change_translation on every write
const canChange = computed(() => User.can?.('change_translation') ?? true)

const columns = [
  { name: 'key', label: tdc('Key'), field: 'key', align: 'left', sortable: true, style: 'max-width: 360px; white-space: normal' },
  { name: 'translation', label: tdc('Translation'), field: 'translation', align: 'left' },
  { name: 'source', label: tdc('Source'), field: 'source', align: 'left' },
  { name: 'actions', label: '', field: 'key', align: 'right' },
]

const filteredRows = computed(() => {
  const term = (search.value || '').trim().toLowerCase()
  if (!term) return rows.value
  return rows.value.filter((row) =>
    row.key.toLowerCase().includes(term) || String(edits.value[row.key] ?? '').toLowerCase().includes(term),
  )
})

const isChanged = (row) => (edits.value[row.key] ?? '') !== (row.translation ?? '')

async function load() {
  loading.value = true
  try {
    const id = route.params.id
    const [{ data: lang }, { data: keys }] = await Promise.all([
      HTTPAuth.get(url({ type: 'u', url: `django_resaas/languages/${id}/` })),
      HTTPAuth.get(url({ type: 'u', url: `django_resaas/languages/${id}/keys/` })),
    ])
    language.value = lang
    rows.value = keys.keys || []
    edits.value = Object.fromEntries(rows.value.map((row) => [row.key, row.translation ?? '']))
  } catch (error) {
    $q.notify({ type: 'negative', message: tdc('Could not load the translations') })
  } finally {
    loading.value = false
  }
}

// one line: an existing Translation row is updated, a key from the module is created as a row
async function save(row) {
  if (!isChanged(row)) return
  const text = edits.value[row.key] ?? ''
  try {
    if (row.translation_id) {
      await HTTPAuth.patch(url({ type: 'u', url: `django_resaas/translations/${row.translation_id}/` }), { translation: text })
    } else {
      const { data } = await HTTPAuth.post(url({ type: 'u', url: 'django_resaas/translations/' }), {
        language: language.value.id,
        chave: row.key,
        translation: text,
      })
      row.translation_id = data.id
      row.source = 'database'
    }
    row.translation = text
    $q.notify({ type: 'positive', message: tdc('Saved') })
  } catch (error) {
    $q.notify({ type: 'negative', message: tdc('Could not save this translation') })
  }
}

function openImport() {
  fileInput.value?.click()
}

async function importFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  const body = new FormData()
  body.append('file', file)
  try {
    const { data } = await HTTPAuth.post(
      url({ type: 'u', url: `django_resaas/languages/${language.value.id}/import_translations/` }),
      body,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    )
    $q.notify({
      type: 'positive',
      message: tdc('Imported: {created} created, {updated} updated, {skipped} skipped', data),
    })
    await load()
  } catch (error) {
    const message = error?.response?.data?.error?.message
    $q.notify({ type: 'negative', message: message || tdc('Could not import the file') })
  }
}

onMounted(load)
</script>
