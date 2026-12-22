<script setup>
// A JSON value in an auto table: a short preview. When editable, a click opens a floating
// editor (the same s-json the forms use, with maximize); the value is sent on close with
// 'inline-patch' as parsed JSON, and only when it is valid.
import { ref, watch, computed } from 'vue'
import { tdc } from '../../services/translation'

const props = defineProps({
  value: { type: [Object, Array, String], required: true },
  canEdit: { type: Boolean, default: false },
})
const emit = defineEmits(['change'])

const asText = v => (typeof v === 'string' ? v : JSON.stringify(v, null, 2))
const draft = ref(asText(props.value))
watch(() => props.value, value => { draft.value = asText(value) })

const preview = computed(() => {
  const compact = typeof props.value === 'string' ? props.value : JSON.stringify(props.value)
  return compact.length > 60 ? `${compact.slice(0, 60)}…` : compact
})

function onHide() {
  if (draft.value === asText(props.value)) return
  try {
    emit('change', JSON.parse(draft.value))
  } catch {
    // an invalid text is not sent: the editor showed the error while it was open
  }
}
</script>

<template>
  <div class="row items-center no-wrap" data-test="cell-json">
    <code class="text-caption ellipsis" style="max-width: 260px">{{ preview }}</code>
    <s-tooltip v-if="canEdit">{{ tdc('Change the value') }}</s-tooltip>

    <q-popup-proxy
      v-if="canEdit"
      transition-show="scale"
      transition-hide="scale"
      @hide="onHide"
    >
      <div class="q-pa-sm" style="min-width: 420px">
        <s-json v-model="draft" />
      </div>
    </q-popup-proxy>
  </div>
</template>
