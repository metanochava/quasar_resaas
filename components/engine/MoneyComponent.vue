<template>
  <s-input
    v-bind="$attrs"
    type="number"
    step="any"
    :prefix="currency || undefined"
    :model-value="modelValue"
    :label="label"
    :min="min"
    :validators="validators"
    class="s-money"
    @update:model-value="v => emit('update:modelValue', v)"
  />
</template>

<script setup>
// An amount in a currency (django_resaas.money.MoneyField). The currency is set by
// the model (default_currency) and is not editable in a form, so it is only shown.
defineOptions({ name: 's-money', inheritAttrs: false })

defineProps({
  modelValue: { type: [String, Number], default: null },
  label: { type: String, default: '' },
  currency: { type: String, default: '' },
  min: { type: [Number, String], default: 0 },
  validators: { type: Array, default: () => [] }
})
const emit = defineEmits(['update:modelValue'])
</script>
