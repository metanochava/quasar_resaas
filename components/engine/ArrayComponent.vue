<template>
  <q-select
    v-bind="$attrs"
    :model-value="list"
    :label="label"
    :hint="hint"
    :placeholder="placeholder"
    multiple
    use-input
    use-chips
    hide-dropdown-icon
    new-value-mode="add-unique"
    input-debounce="0"
    outlined
    class="s-array"
    @update:model-value="onChange"
  />
</template>

<script setup>
// PostgreSQL ArrayField: a list of values of one base type, shown as chips.
// Items are typed and confirmed with Enter; numeric base types are converted.
import { computed } from 'vue'

defineOptions({ name: 's-array', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  baseType: { type: String, default: 'CharField' },
  label: { type: String, default: '' },
  hint: { type: String, default: '' },
  placeholder: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue'])

const NUMERIC = ['IntegerField', 'BigIntegerField', 'SmallIntegerField', 'PositiveIntegerField', 'FloatField', 'DecimalField']

const list = computed(() => (Array.isArray(props.modelValue) ? props.modelValue : []))

function onChange(values) {
  const items = (values || []).map(v => (NUMERIC.includes(props.baseType) ? Number(v) : v))
  emit('update:modelValue', items.filter(v => v !== '' && v !== null && !Number.isNaN(v)))
}
</script>
