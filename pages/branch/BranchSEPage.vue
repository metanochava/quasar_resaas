<template>
  <q-page class="q-pa-sm ">
    <!-- FORM -->
    <div v-if="Branch.loading" class="flex flex-center q-pa-lg">
      <q-spinner :color="$q.dark.isActive ? 'white' : 'primary'" size="48px" />
    </div>
    <FormTwo
      v-else
      :store="Branch"
      :ignore-fields="ignoreFields"
      @saved="onSaved"
    >
      <template #right>
        <AddressLocationPicker
          :model-value="Branch.form.address"
          :card-title="Branch.form.name"
          :card-image="Branch.form.photo"
          :card-text="Branch.form.description"
          @update:model-value="Branch.form = { ...Branch.form, address: $event }"
        />
      </template>

      <!-- opening hours inside the form, under the fields (once the branch exists) -->
      <template #bottom>
        <BranchOpeningHours v-if="route.params.id" :branch-id="route.params.id" />
      </template>
    </FormTwo>

  </q-page>
</template>


<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useBranchStore } from '../../stores/BranchStore'
import FormTwo from '../../components/auto/FormTwo.vue'
import AddressLocationPicker from '../../components/address/AddressLocationPicker.vue'
import BranchOpeningHours from '../../components/branch/BranchOpeningHours.vue'

// ---------------- ROUTE ----------------
const route = useRoute()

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

// ---------------- PERMISSIONS ----------------
function canDo(perm) {
  if (!perm) return true
  return true
}

// ---------------- LOAD DATA ----------------
async function load(id) {

  if (!id) {

    Branch.resetForm?.()
    return
  }


  // 🔥 avoids duplicate calls with a safe comparison
  if (String(Branch.row?.id) === String(id)) {
    Branch.form = Branch.row 
    return
  }

  Branch.row =  await Branch.getById(id)
}

// ---------------- INIT ----------------
async function init() {
  try {
    ready.value = false

    await Branch.init()

    const id = route.params.id
    await load(id)

    ready.value = true

  } catch (err) {
    console.error('Error initializing page:', err)
  }
}

// ---------------- WATCH ROUTE (FIXED) ----------------
watch(
  () => route.params,
  async (params) => {
    if (!params) return

    const id = params.id

    // 🔥 always reloads when the route changes
    await load(id)
  },
  { immediate: false } // init already handles the first load
)

// ---------------- EVENTS ----------------
function onSaved(res) {
  // console.log('Saved successfully', res)
}

// ---------------- LIFECYCLE ----------------
onMounted(init)
</script>