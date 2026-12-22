<script setup>
// A stored file in an auto table: the same preview card as the forms (FilePreviewCard), compact.
// Every kind is shown (image, PDF, video, audio, text, other) as its content only; a click opens it full screen.
import { computed } from 'vue'
import FilePreviewCard from '../engine/FilePreviewCard.vue'

const props = defineProps({
  value: { type: [Object, String], required: true },
})

// the card takes an object; a plain URL string becomes {url}
const file = computed(() => (typeof props.value === 'string' ? { url: props.value } : props.value))
</script>

<template>
  <div class="file-cell" data-test="cell-file">
    <FilePreviewCard :file="file" thumb-height="40px" compact />
  </div>
</template>

<style scoped>
.file-cell {
  width: 64px;
  height: 40px;
  overflow: hidden;
}

/* the card keeps its preview inside the row: no shadow, border or gap */
.file-cell :deep(.q-card) {
  height: 40px;
  box-shadow: none;
  border: 0;
  overflow: hidden;
}
</style>
