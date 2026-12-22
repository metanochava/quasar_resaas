<script setup>
// error, error-message, required, validators, disable... reach the text box (s-input)
defineOptions({ name: 's-color-field', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: String, default: null },
  label: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue'])

function apply(color) {
  emit('update:modelValue', color)
}
</script>

<template>
  <!-- the swatch sits inside the input (prepend), so the field reads as one input group -->
  <s-input
    v-bind="$attrs"
    :model-value="modelValue"
    clearable
    :label="label"
    class="color-field"
    data-test="color-field"
    @update:model-value="apply"
  >
    <template #prepend>
      <div class="color-field-swatch cursor-pointer" :style="modelValue ? { backgroundColor: modelValue, backgroundImage: 'none' } : {}">
        <q-icon v-if="!modelValue" name="colorize" size="14px" class="text-grey-6" />

        <q-popup-proxy transition-show="scale" transition-hide="scale">
          <q-color :model-value="modelValue || '#1976D2'" format-model="hex" @update:model-value="apply" />
        </q-popup-proxy>
      </div>
    </template>
  </s-input>
</template>

<style scoped>
.color-field-swatch {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  margin: 0 8px 0 0;
  border: 1px solid rgba(128, 128, 128, .35);
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background-image: linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%);
  background-size: 10px 10px;
  background-position: 0 0, 0 5px, 5px -5px, -5px 0px;
}
</style>
