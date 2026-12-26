<template>
  <!-- /q/display/:token - the waiting-room screen (public, no session): only
       ticket numbers and counters ever reach it -->
  <q-layout view="lll lll lll">
    <q-page-container>
      <q-page class="queue-display column no-wrap" data-test="queue-display">
        <div v-if="missing" class="col flex flex-center text-h4" data-test="display-missing">
          {{ tdc('This screen is not available.') }}
        </div>
        <template v-else>
          <div class="row items-center q-pa-md">
            <div class="text-h4">{{ tdc('Please go to the counter') }}</div>
            <q-space />
            <q-badge v-if="offline" color="warning" text-color="black" class="text-h6" data-test="display-offline">{{ tdc('No connection') }}</q-badge>
            <q-btn v-if="sound && !audible" color="primary" icon="volume_up" :label="tdc('Turn the sound on')" data-test="display-sound" @click="turnOn" />
          </div>
          <div v-if="!calls.length" class="col flex flex-center text-h3">{{ tdc('Waiting for the next call') }}</div>
          <div aria-live="polite">
            <div
              v-for="(call, index) in calls" :key="call.number" data-test="display-call"
              class="row items-center justify-between queue-call"
              :class="{ 'queue-call--first': index === 0, 'queue-call--new': fresh.has(call.number) }"
            >
              <span class="text-weight-bold">{{ call.number }}</span><span>{{ call.counter }}</span>
            </div>
          </div>
        </template>
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'

import { usePolling } from '../../composables/usePolling'
import { tdc } from '../../services/translation'
import { useQueueStore } from '../../stores/QueueStore'
import { enable, play } from './chime'

const route = useRoute()
const Queue = useQueueStore()
const calls = ref([])
const sound = ref(false)
const audible = ref(false)
const missing = ref(false)
const fresh = ref(new Set())
let seen = null // null: the first answer is what was already on, not a new call

const { offline } = usePolling(async () => {
  let data
  try {
    data = await Queue.publicDisplay(route.params.token)
  } catch (error) {
    // switched off or removed; it comes back by itself if switched on again
    if (error?.response?.status === 404) { missing.value = true; calls.value = []; seen = null; return }
    throw error
  }
  missing.value = false
  sound.value = data.sound
  // number + call_count: calling somebody again sounds again
  const keys = data.calls.map((call) => `${call.number}#${call.call_count}#${call.called_at}`)
  const news = seen ? data.calls.filter((_, index) => !seen.has(keys[index])) : []
  seen = new Set(keys)
  calls.value = data.calls
  fresh.value = new Set(news.map((call) => call.number))
  if (news.length && data.sound) play()
}, { interval: 3000, maxDelay: 15000, whenHidden: true })

async function turnOn() {
  audible.value = await enable().catch(() => false)
  if (audible.value) play()
}
</script>

<style scoped>
.queue-display { background: #10233b; color: #fff; }
.queue-call { padding: 1.5vh 4vw; font-size: 6vh; border-top: 1px solid rgba(255, 255, 255, .2); }
.queue-call--first { font-size: 13vh; }
.queue-call--new { animation: queue-flash 1s ease-in-out 3; }
@keyframes queue-flash { 50% { background: #f2c037; color: #10233b; } }
@media (prefers-reduced-motion: reduce) { .queue-call--new { animation: none; background: #f2c037; color: #10233b; } }
</style>
