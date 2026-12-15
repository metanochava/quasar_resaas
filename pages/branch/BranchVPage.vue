<template>
  <q-page class="q-pa-sm">
    <!-- loading -->
    <div v-if="!ready || Branch.loading" class="flex flex-center q-pa-lg">
      <q-spinner :color="$q.dark.isActive ? 'white' : 'primary'" size="48px" />
    </div>

    <!-- not found / not in this Entity (the backend scopes the lookup) -->
    <s-card
      v-else-if="!Branch.row"
      flat
      bordered
      class="q-pa-xl text-center"
      data-test="branch-not-found"
    >
      <q-icon name="store" size="56px" color="grey-6" />
      <div class="text-h6 q-mt-md">{{ tdc('Branch not found.') }}</div>
    </s-card>

    <template v-else>
      <!-- hero: the branch at a glance -->
      <s-card flat bordered class="q-mb-md" data-test="branch-hero">
        <div class="row items-center no-wrap q-pa-md q-col-gutter-md">
          <div class="col-auto">
            <q-avatar
              v-if="!Branch.row.photo"
              rounded
              size="72px"
              color="primary"
              text-color="white"
              icon="store"
            />
            <q-img
              v-else
              :src="Branch.row.photo"
              fit="cover"
              style="width: 72px; height: 72px; border-radius: 12px"
            />
          </div>
          <div class="col">
            <div class="text-overline text-grey-7">{{ tdc('Branch') }}</div>
            <div class="text-h5 text-weight-bold ellipsis">{{ Branch.row.name }}</div>
            <div v-if="Branch.row.description" class="text-body2 text-grey-8 q-mt-xs">
              {{ Branch.row.description }}
            </div>
          </div>
        </div>
      </s-card>

      <!-- the branch fields (editable with its own permission) -->
      <FormTwo
        :store="Branch"
        :ignore-fields="ignoreFields"
        @saved="onSaved"
      >
        <!-- opening hours inside the form, under the fields: add/remove
             controls only show with add_/delete_branchopeninghours -->
        <template #right>
          <AddressLocationPicker
            :model-value="Branch.form.address"
            :card-title="Branch.form.name"
            :card-image="Branch.form.photo"
            :card-text="Branch.form.description"
            readonly
          />
        </template>

        <template #bottom>
          <BranchOpeningHours v-if="route.params.id" :branch-id="route.params.id" />
        </template>
      </FormTwo>
    </template>
  </q-page>
</template>


<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useQuasar } from 'quasar'
import { useBranchStore } from '../../stores/BranchStore'
import { tdc } from '../../services/translation'
import FormTwo from '../../components/auto/FormTwo.vue'
import AddressLocationPicker from '../../components/address/AddressLocationPicker.vue'
import BranchOpeningHours from '../../components/branch/BranchOpeningHours.vue'

// ---------------- ROUTE / QUASAR ----------------
const route = useRoute()
const $q = useQuasar()

// ---------------- STORE ----------------
const Branch = useBranchStore()

// ---------------- STATE ----------------
const ready = ref(false)

const ignoreFields = [
  'id',
  'created_at',
  'updated_at',
  'created_by',
  'updated_by',
  'deleted_at'
]

// ---------------- LOAD DATA ----------------
// getById() sets both row and form from the backend; a failed lookup
// (unknown id, or a branch of another Entity) leaves row empty -> "not found".
async function load(id) {
  if (!id) {
    Branch.resetForm?.()
    return
  }

  // avoids a duplicate request when the record is already the one shown
  if (String(Branch.row?.id) === String(id) && !Branch.persistRestored?.('row')) return

  try {
    await Branch.getById(id, { force: true })
  } catch (err) {
    Branch.row = null
    console.error('Error loading branch:', err)
  }
}

// ---------------- INIT ----------------
async function init() {
  try {
    ready.value = false
    await Branch.init()
    await load(route.params.id)
  } catch (err) {
    console.error('Error initializing page:', err)
  } finally {
    ready.value = true
  }
}

// ---------------- WATCH ROUTE ----------------
watch(
  () => route.params.id,
  async (id) => {
    await load(id)
  }
)

// ---------------- EVENTS ----------------
function onSaved() {
  // the store already refreshed row/form after the save
}

// ---------------- LIFECYCLE ----------------
onMounted(init)
</script>
