<template>
  <s-input
    v-bind="$attrs"
    type="number"
    step="any"
    suffix="%"
    :model-value="modelValue"
    :label="label"
    :min="min"
    :max="max"
    :validators="[inRange, ...validators]"
    class="s-percentage"
    @update:model-value="v => emit('update:modelValue', v)"
  />
</template>

<script setup>
// A percentage (django_resaas.fields.percentage.PercentageField): a number shown
// with the % sign; the range is checked here as well as by the model
import { tdc } from '../../services/translation'

defineOptions({ name: 's-percentage', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: [String, Number], default: null },
  label: { type: String, default: '' },
  min: { type: [Number, String], default: 0 },
  max: { type: [Number, String], default: 100 },
  validators: { type: Array, default: () => [] }
})
const emit = defineEmits(['update:modelValue'])

const inRange = v => {
  if (v === null || v === undefined || v === '') return true
  const n = Number(v)
  if (Number.isNaN(n)) return tdc('Invalid value')
  return (n >= Number(props.min) && n <= Number(props.max)) || tdc('Percentage must be between 0 and 100')
}
</script>
