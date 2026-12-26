<template>
  <q-page class="q-pa-md">
    <s-page-title :title="tdc('Queue attendance')" icon="support_agent" />

    <div class="row q-col-gutter-md q-mb-md">
      <div class="col-12 col-sm-6">
        <s-select v-model="queueId" :options="options(Queue.queues)" emit-value map-options :label="tdc('Queue')" data-test="pick-queue" />
      </div>
      <div class="col-12 col-sm-6">
        <s-select v-model="counterId" :options="options(Queue.counters)" emit-value map-options :label="tdc('Queue counter')" data-test="pick-counter" />
      </div>
    </div>

    <q-banner v-if="offline" class="bg-warning text-black q-mb-md" rounded data-test="offline">
      {{ tdc('No connection. The list may be out of date.') }}
    </q-banner>

    <div class="row q-col-gutter-md">
      <div class="col-12 col-md-5">
        <s-card flat bordered class="q-pa-md text-center">
          <template v-if="current">
            <div class="text-caption">{{ tdc(labelOf(current.status)) }}</div>
            <div class="text-h2 text-weight-bold" data-test="current-number">{{ current.number }}</div>
            <div v-if="current.person">{{ current.person.label }}</div>
            <q-badge v-if="levelOf(current)" :color="levelOf(current).color">{{ tdc(levelOf(current).label) }}</q-badge>
            <div class="row justify-center q-gutter-sm q-mt-md">
              <s-btn
                v-for="item in actions" :key="item.name" :label="item.label" :icon="item.icon" :color="item.color"
                :disable="busy" no-caps :data-test="`act-${item.name}`" @click="act(current, item.name)"
              />
              <s-btn v-if="User.can('cancel_queueticket')" flat color="negative" icon="cancel" label="Cancel" :disable="busy" no-caps data-test="act-cancel" @click="cancel(current)" />
            </div>
          </template>
          <template v-else>
            <div class="text-grey-7 q-mb-md">{{ tdc('Nobody at this counter') }}</div>
            <s-btn
              v-if="User.can('call_queueticket')" color="primary" size="xl" icon="campaign" label="Call next" no-caps
              :loading="busy" :disable="!queueId || !counterId || busy" data-test="call-next" @click="callNext"
            />
          </template>
        </s-card>
      </div>

      <div class="col-12 col-md-7">
        <div class="text-subtitle1 q-mb-sm">
          {{ tdc('Waiting') }} <q-badge color="primary" data-test="waiting-count">{{ Queue.waiting.length }}</q-badge>
        </div>
        <q-list bordered separator>
          <q-item v-if="!Queue.waiting.length">
            <q-item-section class="text-grey-7">{{ tdc('Nobody is waiting in this queue.') }}</q-item-section>
          </q-item>
          <q-item v-for="ticket in Queue.waiting" :key="ticket.id" data-test="waiting-row">
            <q-item-section>
              <q-item-label class="text-weight-bold">{{ ticket.number }}</q-item-label>
              <q-item-label caption>
                {{ ticket.person?.label }}
                {{ minutesSince(ticket.checked_in_at, now) }} min
                <span v-if="ticket.overdue" class="text-negative text-weight-bold">· {{ tdc('Over the time limit') }}</span>
              </q-item-label>
            </q-item-section>
            <q-item-section v-if="clinical" side>
              <q-badge v-if="levelOf(ticket)" :color="levelOf(ticket).color">{{ tdc(levelOf(ticket).label) }}</q-badge>
              <q-badge v-else outline color="grey-7">{{ tdc('Not triaged') }}</q-badge>
            </q-item-section>
            <q-item-section side>
              <div class="row q-gutter-xs">
                <s-btn v-if="clinical && User.can('classify_queueticket')" flat round icon="monitor_heart" :aria-label="tdc('Classify')" data-test="classify" @click="classify(ticket)" />
                <s-btn v-if="User.can('call_queueticket')" flat round icon="campaign" :aria-label="tdc('Call')" :disable="!counterId || !!current || busy" data-test="call-one" @click="act(ticket, 'call', { counter: counterId })" />
                <s-btn v-if="User.can('cancel_queueticket')" flat round color="negative" icon="cancel" :aria-label="tdc('Cancel')" :disable="busy" @click="cancel(ticket)" />
              </div>
            </q-item-section>
          </q-item>
        </q-list>

        <template v-if="aside.length">
          <div class="text-subtitle1 q-my-sm">{{ tdc('Paused, absent or not arrived yet') }}</div>
          <q-list bordered separator>
            <q-item v-for="ticket in aside" :key="ticket.id" data-test="aside-row">
              <q-item-section>
                <q-item-label class="text-weight-bold">{{ ticket.number }}</q-item-label>
                <q-item-label caption>{{ ticket.person?.label }}
                  {{ valueOf(ticket.status) === 'waiting' ? tdc('Not arrived yet') : tdc(labelOf(ticket.status)) }}
                </q-item-label>
              </q-item-section>
              <q-item-section side>
                <s-btn v-if="asideAction(ticket)" flat :label="asideAction(ticket).label" :icon="asideAction(ticket).icon" no-caps :disable="busy" data-test="aside-action" @click="act(ticket, asideAction(ticket).name)" />
              </q-item-section>
            </q-item>
          </q-list>
        </template>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'

import { getUserPreference, setUserPreference } from '../../base/persistence'
import { usePolling } from '../../composables/usePolling'
import { sDialog } from '../../services/dialog'
import { tdc } from '../../services/translation'
import { useQueueStore } from '../../stores/QueueStore'
import { useUserStore } from '../../stores/UserStore'
import { CANCEL_REASONS, LEVELS, labelOf, levelOf, minutesSince, valueOf } from './format'

const Queue = useQueueStore()
const User = useUserStore()

const queueId = ref(null)
const counterId = ref(null)
const busy = ref(false)
const now = ref(Date.now())

const current = computed(() => Queue.current)
const aside = computed(() => Queue.aside)
const clinical = computed(() => valueOf(Queue.queues.find((q) => q.id === queueId.value)?.kind) === 'clinical')
const options = (rows) => rows.map((row) => ({ label: row.name, value: row.id }))

const ACTIONS = {
  called: [
    { name: 'start', label: 'Start', icon: 'play_arrow', color: 'positive', can: 'serve_queueticket' },
    { name: 'recall', label: 'Call again', icon: 'replay', color: 'primary', can: 'call_queueticket' },
    { name: 'no_show', label: 'No show', icon: 'person_off', color: 'warning', can: 'call_queueticket' },
    { name: 'requeue', label: 'Return to the queue', icon: 'undo', color: 'grey-7', can: 'call_queueticket' },
  ],
  in_service: [
    { name: 'complete', label: 'Complete', icon: 'check_circle', color: 'positive', can: 'serve_queueticket' },
    { name: 'pause', label: 'Pause', icon: 'pause', color: 'grey-7', can: 'serve_queueticket' },
  ],
}
const ASIDE = {
  paused: { name: 'resume', label: 'Resume', icon: 'play_circle', can: 'serve_queueticket' },
  no_show: { name: 'requeue', label: 'Return to the queue', icon: 'undo', can: 'call_queueticket' },
  waiting: { name: 'check_in', label: 'Check in', icon: 'how_to_reg', can: 'check_in_queueticket' },
}
const actions = computed(() => (ACTIONS[valueOf(current.value?.status)] || []).filter((item) => User.can(item.can)))
const asideAction = (ticket) => {
  const item = ASIDE[valueOf(ticket.status)]
  return item && User.can(item.can) ? item : null
}

const { offline, refresh } = usePolling(async () => {
  now.value = Date.now()
  const quiet = { silent: true }
  await Promise.all([
    queueId.value && Queue.loadWaiting(queueId.value, quiet),
    queueId.value && Queue.loadAside(queueId.value, quiet),
    counterId.value && Queue.loadCurrent(counterId.value, quiet),
  ])
}, { interval: 5000 })

async function run(operation) {
  if (busy.value) return
  busy.value = true
  try {
    await operation()
  } catch {
    // the API client already showed the message; the list below is refreshed
  } finally {
    busy.value = false
    refresh()
  }
}

const callNext = () => run(() => Queue.callNext(queueId.value, counterId.value))
const act = (ticket, action, payload) => run(() => Queue.act(ticket.id, action, payload))

function choose(title, items, onOk) {
  sDialog({
    title: tdc(title),
    options: { type: 'radio', model: null, items: items.map((item) => ({ label: tdc(item.label), value: item.value })), isValid: (value) => value !== null },
    cancel: true,
  }).onOk(onOk)
}
const cancel = (ticket) => choose('Why is this ticket cancelled?', CANCEL_REASONS, (reason) => act(ticket, 'cancel', { reason }))
const classify = (ticket) => choose('Clinical level', LEVELS, (level) => act(ticket, 'classify', { level }))

const userId = () => User.data?.id
watch(queueId, (value) => { setUserPreference(userId(), 'queue', value); Queue.waiting = []; Queue.aside = []; refresh() })
watch(counterId, (value) => { setUserPreference(userId(), 'queue_counter', value); Queue.current = null; refresh() })

onMounted(async () => {
  await Queue.loadSetup().catch(() => {})
  const known = (rows, id) => (rows.some((row) => row.id === id) ? id : null)
  queueId.value = known(Queue.queues, getUserPreference(userId(), 'queue'))
  counterId.value = known(Queue.counters, getUserPreference(userId(), 'queue_counter'))
})
</script>
