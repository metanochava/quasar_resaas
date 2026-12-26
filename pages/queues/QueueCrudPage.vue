<template>
  <q-page class="q-pa-sm">
    <s-auto-crud :key="model" app="queues" :model="model" :can="User.can" :ignoreFields="IGNORED" />
  </q-page>
</template>

<script setup>
import { useUserStore } from '../../stores/UserStore'

defineProps({ model: { type: String, required: true } })
const IGNORED = ['created_at', 'updated_at', 'created_by', 'updated_by', 'deleted_at']
const User = useUserStore()
</script>
