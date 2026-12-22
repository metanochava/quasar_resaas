<script setup>
// A rich text value in an auto table: its plain text. When editable, a click opens a floating
// editor (the same s-editor the forms use); the HTML is sent on close with 'inline-patch'.
import { ref, watch, computed } from 'vue'
import { tdc } from '../../services/translation'
import { plainText } from '../../utils/cellKinds'

const props = defineProps({
  value: { type: String, required: true },
  canEdit: { type: Boolean, default: false },
})
const emit = defineEmits(['change'])

const draft = ref(props.value)
watch(() => props.value, value => { draft.value = value })

const text = computed(() => {
  const plain = plainText(props.value)
  return plain.length > 80 ? `${plain.slice(0, 80)}…` : plain
})

function onHide() {
  if (draft.value !== props.value) emit('change', draft.value)
}
</script>

<template>
  <div class="row items-center no-wrap" data-test="cell-editor">
    <span class="ellipsis" style="max-width: 300px">{{ text }}</span>
    <s-tooltip v-if="canEdit">{{ tdc('Change the value') }}</s-tooltip>

    <q-popup-proxy
      v-if="canEdit"
      transition-show="scale"
      transition-hide="scale"
      @hide="onHide"
    >
      <div class="q-pa-sm" style="min-width: 480px">
        <s-editor v-model="draft" />
      </div>
    </q-popup-proxy>
  </div>
</template>
