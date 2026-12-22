<template>
  <!-- JSON as a plain code-style editor: monospace text, no toolbar, and a maximize button -->
  <s-input
    v-bind="$attrs"
    type="textarea"
    autogrow
    :model-value="modelValue"
    :label="label"
    :placeholder="placeholder"
    :validators="[validJson]"
    class="s-json"
    input-class="s-json__text"
    data-test="json-editor"
    @update:model-value="v => emit('update:modelValue', v)"
  >
    <template #append>
      <s-btn
        flat dense round icon="open_in_full"
        data-test="json-maximize"
        @click="maximized = true"
      >
        <s-tooltip>{{ tdc('Maximize') }}</s-tooltip>
      </s-btn>
    </template>
  </s-input>

  <q-dialog v-model="maximized" maximized>
    <s-modal-card :title="label || tdc('JSON')" icon="data_object" footer-raw flush @close="maximized = false">
      <textarea
        class="s-json__full full-width"
        :value="modelValue"
        spellcheck="false"
        data-test="json-maximized-text"
        @input="e => emit('update:modelValue', e.target.value)"
      />
      <template #footer>
        <div class="row justify-end full-width q-pa-sm">
          <s-btn color="primary" unelevated :label="tdc('Close')" data-test="json-minimize" @click="maximized = false">
            <s-tooltip>{{ tdc('Back to the form') }}</s-tooltip>
          </s-btn>
        </div>
      </template>
    </s-modal-card>
  </q-dialog>
</template>

<script setup>
// JSON as text: the value is the JSON string the backend stores in a JSONField
// (the automatic forms validate it with the same rule, utils/autoForm.js)
import { ref } from 'vue'
import { tdc } from '../../services/translation'

defineOptions({ name: 's-json', inheritAttrs: false })

defineProps({
  modelValue: { type: String, default: null },
  label: { type: String, default: '' },
  placeholder: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])

const maximized = ref(false)

const validJson = v => {
  if (v === null || v === undefined || v === '') return true
  try {
    JSON.parse(String(v))
    return true
  } catch {
    return tdc('Invalid JSON')
  }
}
</script>

<style scoped>
.s-json :deep(.s-json__text) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px;
}

.s-json__full {
  min-height: 70vh;
  padding: 12px;
  border: none;
  outline: none;
  resize: none;
  background: transparent;
  color: inherit;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 13px;
}
</style>
