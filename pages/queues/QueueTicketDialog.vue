<template>
  <!-- Dashboard dialog "queues.ticket": the ticket of a row (`ticket_id` and
       `ticket`), or a new one from the action's `request` when it has none -->
  <q-dialog :model-value="modelValue" @update:model-value="close">
    <s-modal-card :title="tdc('Ticket')" icon="confirmation_number" width="380px" @close="close">
      <QueueTicketCard v-if="ticket" :number="ticket.number" :queue="ticket.queue?.label" :qr="qr" />
      <div v-else class="text-center q-pa-lg"><q-spinner size="32px" color="primary" /></div>
      <template #footer>
        <s-btn color="primary" icon="print" label="Print" no-caps :disable="!ticket" data-test="print-ticket" @click="print" />
      </template>
    </s-modal-card>
  </q-dialog>
</template>

<script setup>
import { onMounted, ref } from 'vue'

import { resolveTemplate } from '../../services/dashboardActions'
import { tdc } from '../../services/translation'
import { useQueueStore } from '../../stores/QueueStore'
import QueueTicketCard from './QueueTicketCard.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  context: { type: Object, default: null },
  action: { type: Object, default: null },
})
const emit = defineEmits(['update:modelValue', 'saved'])

const Queue = useQueueStore()
const ticket = ref(null)
const qr = ref(null)
let issued = false

// "saved" closes the dialog and reloads the dashboard: only after a new ticket was read
const close = () => (issued ? emit('saved', ticket.value) : emit('update:modelValue', false))
const print = () => window.print()

onMounted(async () => {
  const row = props.context || {}
  try {
    if (row.ticket_id) {
      ticket.value = { id: row.ticket_id, number: row.ticket }
    } else {
      ticket.value = await Queue.issueAt(resolveTemplate(props.action.request.endpoint, row))
      issued = true
    }
  } catch {
    return close() // the API client already showed the message
  }
  // without the code the number is still valid
  qr.value = await Queue.qr(ticket.value.id).catch(() => null)
})
</script>
