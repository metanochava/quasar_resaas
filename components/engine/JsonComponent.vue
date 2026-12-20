<template>
  <s-input
    v-bind="$attrs"
    type="textarea"
    autogrow
    :model-value="modelValue"
    :label="label"
    :placeholder="placeholder"
    :validators="[validJson]"
    class="s-json"
    @update:model-value="v => emit('update:modelValue', v)"
  />
</template>

<script setup>
// JSON as text: the value is the JSON string the backend stores in a JSONField
// (the automatic forms validate it with the same rule, utils/autoForm.js)
import { tdc } from '../../services/translation'

defineOptions({ name: 's-json', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: String, default: null },
  label: { type: String, default: '' },
  placeholder: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])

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
