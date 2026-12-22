<template>
  <s-input
    v-bind="$attrs"
    :model-value="modelValue"
    :label="label ? tdc(label) : ''"
    :placeholder="placeholder || '[D ]HH:MM[:SS]'"
    :hint="hint ? tdc(hint) : tdc('Format: [days] HH:MM[:SS[.ffffff]]')"
    :validators="[validDuration, ...validators]"
    class="s-duration"
    @update:model-value="v => emit('update:modelValue', v)"
  />
</template>

<script setup>
// A duration (Django DurationField): the text Django reads and writes,
// "[D ]HH:MM[:SS[.ffffff]]", e.g. "1 02:30:00" or "00:45:10.5"
import { tdc } from '../../services/translation'

defineOptions({ name: 's-duration', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: String, default: null },
  label: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  hint: { type: String, default: '' },
  validators: { type: Array, default: () => [] }
})
const emit = defineEmits(['update:modelValue'])

const DURATION_RE = /^-?(\d+\s+)?\d+:\d{2}(:\d{2}(\.\d{1,6})?)?$/

const validDuration = v => {
  if (v === null || v === undefined || v === '') return true
  return DURATION_RE.test(String(v).trim()) || tdc('Invalid duration')
}
</script>
