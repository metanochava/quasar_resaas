<template>
  <q-page class="q-pa-sm">
    <s-card v-if="Queue.displays.length" flat bordered class="q-pa-md q-mb-md">
      <div class="text-subtitle1">{{ tdc('Open a screen') }}</div>
      <div class="text-caption q-mb-sm">{{ tdc('Open it on the television of the waiting room. It needs no sign in.') }}</div>
      <s-btn
        v-for="display in Queue.displays" :key="display.id" class="q-mr-sm" icon="tv" :label="display.name" no-caps
        target="_blank" :href="router.resolve({ name: 'queueDisplay', params: { token: display.public_token } }).href"
        data-test="open-display"
      />
    </s-card>
    <s-auto-crud app="queues" model="QueueDisplay" :can="User.can" :ignoreFields="IGNORED" />
  </q-page>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'

import { tdc } from '../../services/translation'
import { useQueueStore } from '../../stores/QueueStore'
import { useUserStore } from '../../stores/UserStore'

const IGNORED = ['created_at', 'updated_at', 'created_by', 'updated_by', 'deleted_at', 'public_token']
const router = useRouter()
const Queue = useQueueStore()
const User = useUserStore()
onMounted(() => Queue.loadDisplays().catch(() => {}))
</script>
