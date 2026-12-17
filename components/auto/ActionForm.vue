<template>

  <!-- a plain bar, not a card: it sits inside the footer of the card it
       belongs to (FormTwo / FormModal), so the buttons stay inside it -->
  <div class="q-pa-sm">

    <div class="row col-12 items-center">

      <!-- =====================================
          LEFT
      ====================================== -->

      <div class="col-auto row no-wrap justify-start q-gutter-sm action-form-btns">

        <s-btn
          v-if="
            has('delete') &&
            User.can(
              store.permissions?.delete ||
              'delete_' + (store.model || '').toLowerCase()
            )
          "
          v-show="isEdit"
          type="button"
          color="negative"
          unelevated
          icon="delete"
          :loading="store.saving"
          :label="tdc('Delete')"
          @click="showConfirmDelete = true"
        >
          <s-tooltip>{{ tdc('Delete this record') }}</s-tooltip>
        </s-btn>

      </div>


      <!-- =====================================
          RIGHT
      ====================================== -->

      <div class="col row no-wrap justify-end q-gutter-sm action-form-btns">

        <!-- CANCEL -->
        <s-btn
          v-if="has('cancel')"
          flat
          color="grey-7"
          icon="close"
          :label="tdc('Cancel')"
          @click="emit('cancel')"
        >
          <s-tooltip>{{ tdc('Leave without saving') }}</s-tooltip>
        </s-btn>

        <!-- RESET -->
        <s-btn
          v-if="has('reset')"
          flat
          type="reset"
          color="warning"
          icon="restart_alt"
          :label="tdc('Reset')"
          @click="reset"
        >
          <s-tooltip>{{ tdc('Undo the changes not saved') }}</s-tooltip>
        </s-btn>

        <!-- EDIT -->
        <s-btn
          v-if="
            has('edit') &&
            User.can(
              store.permissions?.change ||
              'change_' + (store.model || '').toLowerCase()
            )
          "
          v-show="isEdit"
          type="submit"
          color="positive"
          unelevated
          icon="save_as"
          :loading="store.saving"
          :label="tdc('Edit')"
          @click="emit('save')"
        >
          <s-tooltip>{{ tdc('Save the changes') }}</s-tooltip>
        </s-btn>

        <!-- SAVE -->
        <s-btn
          v-if="
            has('save') &&
            User.can(
              store.permissions?.add ||
              'add_' + (store.model || '').toLowerCase()
            )
          "
          v-show="!isEdit"
          type="submit"
          color="primary"
          unelevated
          icon="save"
          :loading="store.saving"
          :label="tdc('Save')"
          @click="emit('save')"
        >
          <s-tooltip>{{ tdc('Save the record') }}</s-tooltip>
        </s-btn>

      </div>

    </div>

    <s-confirm-delete
      v-model="showConfirmDelete"
      type="delete"
      :row="store?.form"
      @confirm="deleteRecord"
    />

  </div>


</template>


<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import { useUserStore } from '../../stores/UserStore'
import { tdc } from '../../services/translation'

// =============================================
// PROPS
// =============================================

const props = defineProps({

  store: {
    type: Object,
    required: true
  },

  reform: {
    type: Object,
    default: null
  },

  buttons: {
    type: Array,
    default: () => [
      'cancel',
      'reset',
      'edit',
      'delete',
      'save'
    ]
  }

})


// =============================================
// EMITS
// =============================================

const emit = defineEmits([
  'save',
  'cancel',
  'reset',
  'delete'
])


// =============================================
// STORE
// =============================================

const User = useUserStore()

const showConfirmDelete = ref(false)


// =============================================
// HELPERS
// =============================================

const has = (button) => {
  return props.buttons.includes(button)
}


// =============================================
// EDIT MODE
// =============================================

const isEdit = computed(() => {

  return !!(
    props.store?.row?.id ||
    props.store?.form?.id
  )

})


// =============================================
// RESET
// =============================================

const reset = () => {

  props.reform?.resetForm?.()

  emit('reset')

}


// =============================================
// DELETE
// =============================================

const deleteRecord = async () => {
  const obj = props.store?.form
  if (props.reform?.delete) {

    await props.reform.delete()

  }
  else if (props.store?.remove) {

    await props.store.remove()

  }

  showConfirmDelete.value = false

  emit('delete', obj)

}

</script>

<style scoped>
/* every button keeps its icon and label on one line (a narrow column used
   to stack the icon above the text) */
.action-form-btns :deep(.q-btn) {
  white-space: nowrap;
  flex-wrap: nowrap;
}
</style>