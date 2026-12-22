<template>
  <q-page class="q-pa-md">
    <s-page-title :title="tdc('Languages')" />

    <q-table
      flat bordered dense
      :rows="languages"
      :columns="columns"
      row-key="id"
      :loading="loading"
      :no-data-label="tdc('No languages')"
    >
      <template #body-cell-actions="props">
        <q-td :props="props" class="text-right">
          <s-btn dense flat round icon="translate" :to="{ name: 'change_language', params: { id: props.row.id } }">
            <s-tooltip>{{ tdc('Open translations') }}</s-tooltip>
          </s-btn>
        </q-td>
      </template>
    </q-table>
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { HTTPAuth, url } from '../../services/api'
import { tdc } from '../../services/translation'

const languages = ref([])
const loading = ref(false)
const columns = [
  { name: 'name', label: tdc('Name'), field: 'name', align: 'left', sortable: true },
  { name: 'code', label: tdc('Code'), field: 'code', align: 'left', sortable: true },
  { name: 'actions', label: '', field: 'id', align: 'right' },
]

onMounted(async () => {
  loading.value = true
  try {
    const { data } = await HTTPAuth.get(url({ type: 'u', url: 'django_resaas/languages/' }))
    languages.value = Array.isArray(data) ? data : (data.results || [])
  } finally {
    loading.value = false
  }
})
</script>
