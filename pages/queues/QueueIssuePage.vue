<template>
  <q-page class="q-pa-md">
    <s-page-title :title="tdc('Issue ticket')" icon="confirmation_number" />

    <div class="row items-center q-gutter-sm q-mb-md">
      <s-toggle v-model="arrived" :label="tdc('The person is already here')" data-test="issue-arrived" />
      <q-space />
      <s-person-search v-if="User.can('view_person') && !person" @select="person = $event" />
      <q-chip v-if="person" removable icon="person" data-test="issue-person" @remove="person = null">
        {{ person.label || person.full_name || person.name }}
      </q-chip>
      <q-chip v-if="sameVisit" removable icon="link" data-test="issue-visit" @remove="sameVisit = null">
        {{ tdc('Same visit as') }} {{ sameVisit.number }}
      </q-chip>
    </div>

    <div v-if="loaded && !Queue.queues.length" class="text-grey-7 text-center q-pa-lg" data-test="issue-empty">
      {{ tdc('There are no active queues yet.') }}
    </div>
    <div class="row q-col-gutter-md">
      <div v-for="queue in Queue.queues" :key="queue.id" class="col-12 col-sm-6 col-md-4">
        <s-btn
          class="full-width" color="primary" size="xl" no-caps :loading="issuing === queue.id"
          :disable="issuing !== null" data-test="issue-queue" @click="issue(queue)"
        >
          {{ queue.name }}
        </s-btn>
      </div>
    </div>

    <q-dialog v-model="open">
      <s-modal-card :title="tdc('Ticket')" icon="confirmation_number" width="380px" @close="open = false">
        <QueueTicketCard v-if="ticket" :number="ticket.number" :queue="ticket.queue?.label" :qr="qr" />
        <template #footer>
          <s-btn flat icon="link" label="Another for the same visit" no-caps @click="linkVisit" />
          <s-btn color="primary" icon="print" label="Print" no-caps @click="print" />
        </template>
      </s-modal-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { onMounted, ref } from 'vue'

import { tdc } from '../../services/translation'
import { useQueueStore } from '../../stores/QueueStore'
import { useUserStore } from '../../stores/UserStore'
import QueueTicketCard from './QueueTicketCard.vue'

const Queue = useQueueStore()
const User = useUserStore()

const loaded = ref(false)
const arrived = ref(true)
const person = ref(null)
const sameVisit = ref(null)
const issuing = ref(null)
const ticket = ref(null)
const qr = ref(null)
const open = ref(false)
// kept after a failure, so that trying again never issues a second ticket
let request = null

async function issue(queue) {
  if (issuing.value !== null) return
  issuing.value = queue.id
  const payload = {
    queue: queue.id, arrived: arrived.value, person: person.value?.id || null, same_visit_as: sameVisit.value?.id || null,
  }
  const signature = JSON.stringify(payload)
  if (request?.signature !== signature) request = { signature, key: crypto.randomUUID() }
  try {
    ticket.value = await Queue.issue({ ...payload, request_key: request.key })
    request = null
    qr.value = null
    open.value = true
    person.value = null
    sameVisit.value = null
    arrived.value = true
    qr.value = await Queue.qr(ticket.value.id)
  } catch {
    // the API client already showed the message
  } finally {
    issuing.value = null
  }
}

function linkVisit() {
  sameVisit.value = ticket.value
  open.value = false
}

const print = () => window.print()

onMounted(async () => {
  await Queue.loadSetup().catch(() => {})
  loaded.value = true
})
</script>
