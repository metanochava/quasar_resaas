<template>
  <div class="s-range row q-col-gutter-sm">
    <div class="col-12 col-sm-6">
      <s-input
        :model-value="bound('lower')"
        :type="inputType"
        :label="tdc('From') + (label ? ' - ' + label : '')"
        outlined
        @update:model-value="v => set('lower', v)"
      />
    </div>
    <div class="col-12 col-sm-6">
      <s-input
        :model-value="bound('upper')"
        :type="inputType"
        :label="tdc('To') + (label ? ' - ' + label : '')"
        outlined
        @update:model-value="v => set('upper', v)"
      />
    </div>
  </div>
</template>

<script setup>
// PostgreSQL range fields: { lower, upper } of one base type.
// The inclusive/exclusive bounds are kept by the backend default ([)).
import { computed } from 'vue'
import { tdc } from '../../services/translation'

defineOptions({ name: 's-range', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: Object, default: () => ({}) },
  baseType: { type: String, default: 'IntegerRangeField' },
  label: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])

const inputType = computed(() => {
  if (props.baseType === 'DateRangeField') return 'date'
  if (props.baseType === 'DateTimeRangeField') return 'datetime-local'
  return 'number'
})

const bound = which => (props.modelValue && props.modelValue[which] !== undefined ? props.modelValue[which] : null)

function set(which, value) {
  emit('update:modelValue', { ...(props.modelValue || {}), [which]: value === '' ? null : value })
}
</script>
