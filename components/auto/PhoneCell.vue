<script setup>
// A phone value in an auto table: flag + number. When editable, a click opens a floating editor
// (the same s-phone the forms use, with the country inside the input); the new value is sent on
// close with 'inline-patch', like the colour cell.
import { ref, watch, computed } from 'vue'
import { tdc } from '../../services/translation'
import { flagOfE164 } from '../../utils/cellValue'

const props = defineProps({
  value: { type: String, required: true },
  canEdit: { type: Boolean, default: false },
})
const emit = defineEmits(['change'])

const flag = computed(() => flagOfE164(props.value))
const draft = ref(props.value)
watch(() => props.value, value => { draft.value = value })

function onHide() {
  if (draft.value && draft.value !== props.value) emit('change', draft.value)
}
</script>

<template>
  <div class="row items-center no-wrap q-gutter-xs" data-test="cell-phone">
    <span v-if="flag" class="phone-cell-flag">{{ flag }}</span>
    <span>{{ value }}</span>
    <s-tooltip v-if="canEdit">{{ tdc('Change the phone number') }}</s-tooltip>

    <q-popup-proxy
      v-if="canEdit"
      transition-show="scale"
      transition-hide="scale"
      @hide="onHide"
    >
      <div class="q-pa-sm" style="min-width: 300px">
        <s-phone v-model="draft" dense />
      </div>
    </q-popup-proxy>
  </div>
</template>

<style scoped>
.phone-cell-flag {
  font-size: 1.1em;
  line-height: 1;
}
</style>
