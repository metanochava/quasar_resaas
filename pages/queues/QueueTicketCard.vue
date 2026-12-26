<template>
  <!-- an issued ticket on the screen and on paper -->
  <div class="text-center queue-print" data-test="issued-ticket">
    <div v-if="queue" class="text-subtitle1">{{ queue }}</div>
    <div class="text-h2 text-weight-bold">{{ number }}</div>
    <template v-if="qr?.image">
      <img :src="qr.image" :alt="tdc('QR code of the ticket')" width="200" height="200">
      <div class="text-caption">{{ tdc('Scan to follow your place in the queue') }}</div>
    </template>
  </div>
</template>

<script setup>
import { tdc } from '../../services/translation'

defineProps({
  number: { type: String, default: '' },
  queue: { type: String, default: '' },
  qr: { type: Object, default: null },
})
</script>

<style>
@media print {
  body:has(.queue-print) * { visibility: hidden; }
  .queue-print, .queue-print * { visibility: visible; }
  .queue-print { position: fixed; inset: 0; }
}
</style>
