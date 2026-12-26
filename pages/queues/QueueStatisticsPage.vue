<template>
  <q-page class="q-pa-md">
    <s-page-title :title="tdc('Queue statistics')" icon="query_stats" />
    <div class="row q-col-gutter-md q-mb-md">
      <div class="col-12 col-sm-4"><s-date v-model="from" :label="tdc('From')" /></div>
      <div class="col-12 col-sm-4"><s-date v-model="to" :label="tdc('To')" /></div>
      <div class="col-12 col-sm-4">
        <s-select v-model="queueId" :options="queues" emit-value map-options clearable :label="tdc('Queue')" />
      </div>
    </div>
    <div v-if="result" class="row q-col-gutter-md">
      <div v-for="item in items" :key="item.label" class="col-6 col-md-3">
        <s-card flat bordered class="q-pa-md text-center" data-test="stat">
          <div class="text-h5 text-weight-bold">{{ item.value }}</div>
          <div class="text-caption">{{ tdc(item.label) }}</div>
        </s-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { date } from 'quasar'

import { tdc } from '../../services/translation'
import { useQueueStore } from '../../stores/QueueStore'
import { duration } from './format'

const Queue = useQueueStore()
const today = date.formatDate(Date.now(), 'YYYY-MM-DD')
const from = ref(today)
const to = ref(today)
const queueId = ref(null)
const result = ref(null)

const queues = computed(() => Queue.queues.map((queue) => ({ label: queue.name, value: queue.id })))
const items = computed(() => [
  { label: 'Average wait', value: duration(result.value.average_wait_seconds) },
  { label: 'Average service time', value: duration(result.value.average_service_seconds) },
  { label: 'Tickets issued', value: result.value.issued },
  { label: 'Completed', value: result.value.completed },
  { label: 'Waiting', value: result.value.waiting },
  { label: 'No show', value: result.value.no_show },
  { label: 'Left without being served', value: result.value.left },
  { label: 'Cancelled', value: result.value.cancelled },
])

let latest = 0
async function load() {
  if (!from.value || !to.value) return
  const mine = ++latest
  const data = await Queue.statistics({ date_from: from.value, date_to: to.value, queue: queueId.value }).catch(() => null)
  if (mine === latest) result.value = data
}
watch([from, to, queueId], load)
onMounted(() => { Queue.loadSetup().catch(() => {}); load() })
</script>
