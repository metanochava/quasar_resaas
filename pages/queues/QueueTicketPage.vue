<template>
  <!-- /q/ticket/:token - what a ticket's QR code opens (public, no session) -->
  <q-page class="row justify-center items-start q-pa-md">
    <s-card flat bordered class="queue-ticket q-pa-lg text-center">
      <div v-if="missing" data-test="ticket-missing">
        <q-icon name="help" size="64px" color="grey-6" />
        <div class="text-h6">{{ tdc('This ticket was not found.') }}</div>
      </div>
      <q-spinner v-else-if="!ticket" size="48px" color="primary" />
      <template v-else>
        <div class="text-caption">{{ ticket.branch }}</div>
        <div class="text-h2 text-weight-bold">{{ ticket.number }}</div>
        <div class="text-h6" aria-live="polite" data-test="ticket-status">{{ message }}</div>
        <div v-if="ticket.counter" class="text-h4 text-primary q-mt-sm" data-test="ticket-counter">{{ ticket.counter }}</div>
        <div v-if="ticket.people_ahead !== null" class="q-mt-md" data-test="ticket-ahead">
          {{ tdc('People ahead of you') }}: <b>{{ ticket.people_ahead }}</b>
        </div>
        <div v-if="offline" class="text-negative q-mt-md">{{ tdc('No connection') }}</div>
      </template>
    </s-card>
  </q-page>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'

import { usePolling } from '../../composables/usePolling'
import { tdc } from '../../services/translation'
import { useQueueStore } from '../../stores/QueueStore'

const route = useRoute()
const Queue = useQueueStore()
const ticket = ref(null)
const missing = ref(false)

const MESSAGES = {
  waiting: 'Waiting', called: 'It is your turn', in_service: 'In service', paused: 'Paused', transferred: 'Transferred',
  completed: 'Completed', cancelled: 'Cancelled', no_show: 'You were called and did not appear. Talk to the reception.',
}
const message = computed(() => tdc(
  ticket.value.status === 'waiting' && !ticket.value.checked_in ? 'Confirm your arrival at the reception' : MESSAGES[ticket.value.status]))

const { offline } = usePolling(async () => {
  try {
    ticket.value = await Queue.publicTicket(route.params.token)
    missing.value = false
  } catch (error) {
    if (error?.response?.status === 404) { missing.value = true; return }
    throw error
  }
}, { interval: 8000, maxDelay: 60000 })
</script>

<style scoped>
.queue-ticket { width: 100%; max-width: 420px; }
</style>
