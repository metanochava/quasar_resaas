<script setup>
// A colour value in an auto table: swatch + code. When editable, a click opens the colour picker;
// the new value is sent on close with the same 'inline-patch' event the boolean toggle uses.
import { ref, watch } from 'vue'
import { tdc } from '../../services/translation'

const props = defineProps({
  value: { type: String, required: true },
  canEdit: { type: Boolean, default: false },
})
const emit = defineEmits(['change'])

const draft = ref(props.value)
watch(() => props.value, value => { draft.value = value })

function onHide() {
  if (draft.value && draft.value !== props.value) emit('change', draft.value)
}
</script>

<template>
  <div class="row items-center no-wrap q-gutter-xs" data-test="cell-color">
    <span
      class="color-cell-swatch"
      :style="{ backgroundColor: value }"
    />
    <span class="text-caption">{{ value }}</span>

    <q-popup-proxy
      v-if="canEdit"
      transition-show="scale"
      transition-hide="scale"
      @hide="onHide"
    >
      <q-color v-model="draft" format-model="hex" no-header-tabs />
    </q-popup-proxy>
    <s-tooltip v-if="canEdit">{{ tdc('Change the colour') }}</s-tooltip>
  </div>
</template>

<style scoped>
.color-cell-swatch {
  display: inline-block;
  width: 16px;
  height: 16px;
  border-radius: 4px;
  border: 1px solid rgba(128, 128, 128, .45);
  flex-shrink: 0;
}
</style>
