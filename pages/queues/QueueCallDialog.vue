<template>
  <!-- Dashboard dialog "queues.call": calls the ticket of a row to a counter -->
  <q-dialog :model-value="modelValue" @update:model-value="$emit('update:modelValue', $event)">
    <s-modal-card :title="`${tdc('Call')} ${context?.ticket || ''}`" icon="campaign" width="380px" @close="$emit('update:modelValue', false)">
      <s-select v-model="counterId" :options="counters" emit-value map-options :label="tdc('Queue counter')" data-test="call-counter" />
      <template #footer>
        <s-btn color="primary" icon="campaign" label="Call" no-caps :loading="busy" :disable="!counterId || busy" data-test="call-confirm" @click="call" />
      </template>
    </s-modal-card>
  </q-dialog>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'

import { getUserPreference, setUserPreference } from '../../base/persistence'
import { tdc } from '../../services/translation'
import { useQueueStore } from '../../stores/QueueStore'
import { useUserStore } from '../../stores/UserStore'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  context: { type: Object, default: null },
  action: { type: Object, default: null },
})
const emit = defineEmits(['update:modelValue', 'saved'])

const Queue = useQueueStore()
const User = useUserStore()
const counterId = ref(null)
const busy = ref(false)
const counters = computed(() => Queue.counters.map((row) => ({ label: row.name, value: row.id })))

async function call() {
  if (busy.value) return
  busy.value = true
  try {
    const ticket = await Queue.act(props.context.ticket_id, 'call', { counter: counterId.value })
    // the same counter as the attendance page, where the service goes on
    setUserPreference(User.data?.id, 'queue_counter', counterId.value)
    emit('saved', ticket)
  } catch {
    // the API client already showed the message; another counter can be chosen
  } finally {
    busy.value = false
  }
}

onMounted(async () => {
  await Queue.loadSetup().catch(() => {})
  const last = getUserPreference(User.data?.id, 'queue_counter')
  if (Queue.counters.some((row) => row.id === last)) counterId.value = last
})
</script>
