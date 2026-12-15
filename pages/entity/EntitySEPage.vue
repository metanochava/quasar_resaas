<template>
  <q-page class="column q-pa-sm full-height overflow-hidden">

    <!-- ===================================================== -->
    <!-- APPS -->
    <!-- ===================================================== -->

    <q-dialog
      v-model="openApps"
      persistent
      full-height
      full-width
    >
      <EntityAppsDialog
        :entity-id="Entity.form?.id"
        :entity-type-id="entityTypeId"
      />
    </q-dialog>


    <!-- ===================================================== -->
    <!-- MODELS -->
    <!-- ===================================================== -->

    <q-dialog
      v-model="openModels"
      persistent
      full-height
      full-width
    >
      <EntityModelsDialog
        :entity-id="Entity.form?.id"
        :entity-type-id="entityTypeId"
      />
    </q-dialog>


    <!-- ===================================================== -->
    <!-- GROUPS -->
    <!-- ===================================================== -->

    <q-dialog
      v-model="openGroups"
      persistent
      full-height
      full-width
    >
      <GroupManager
        :entityId="Entity.form?.id"
      />
    </q-dialog>


    <!-- ===================================================== -->
    <!-- NOTIFICATION PROVIDERS -->
    <!-- ===================================================== -->

    <q-dialog
      v-model="openNotificationCredentials"
      persistent
    >
      <EntityNotificationCredentials
        :entity-id="Entity.form?.id"
      />
    </q-dialog>


    <!-- ===================================================== -->
    <!-- LOADING -->
    <!-- ===================================================== -->

    <div class="col overflow-hidden">

      <div
        v-if="!ready || Entity.loading"
        class="flex flex-center q-pa-lg"
      >

        <q-spinner :color="$q.dark.isActive ? 'white' : 'primary'" size="48px" />

      </div>


      <!-- ===================================================== -->
      <!-- FORM -->
      <!-- ===================================================== -->

      <FormTwo
        v-else

        class="full-height"

        :store="Entity"

        :ignore-fields="ignoreFields"

        @saved="onSaved"

        centerCol="col-8"

        rightCol="col-4"
      >

        <!-- =================================================== -->
        <!-- RIGHT -->
        <!-- =================================================== -->

        <template
          #right
          v-if="Entity.form?.id"
        >

          <ManagementPanel>
            <ManagementItem
              icon="extension"
              :label="tdc('Apps')"
              @click="openApps = true"
            />

            <ManagementItem
              icon="table_chart"
              :label="tdc('Models')"
              @click="openModels = true"
            />

            <ManagementItem
              icon="groups"
              :label="tdc('Groups')"
              @click="openGroups = true"
            />

            <ManagementItem
              icon="palette"
              :label="tdc('Theme Management')"
              @click="openThemeStudio"
            />

            <ManagementItem
              icon="forum"
              :label="tdc('Notification Providers')"
              @click="openNotificationCredentials = true"
            />
          </ManagementPanel>

          <div class="q-mt-md q-gutter-md">
            <EntityBranchesPanel :entity-id="Entity.form?.id" />
            <EntityStoragePanel :entity-id="Entity.form?.id" />
          </div>

        </template>


      </FormTwo>

    </div>

  </q-page>
</template>


<script setup>

import {
  ref,
  computed,
  onMounted,
  watch
} from 'vue'


import {
  useRoute,
  useRouter
} from 'vue-router'


// ===========================================================
// COMPONENTS
// ===========================================================

import FormTwo from '../../components/auto/FormTwo.vue'

import ManagementPanel from '../../components/auto/ManagementPanel.vue'

import ManagementItem from '../../components/auto/ManagementItem.vue'

import GroupManager from '../group/GroupManagerEntity.vue'

import EntityAppsDialog from './EntityAppsDialog.vue'

import EntityModelsDialog from './EntityModelsDialog.vue'

import EntityNotificationCredentials from './EntityNotificationCredentials.vue'

import EntityBranchesPanel from './EntityBranchesPanel.vue'

import EntityStoragePanel from './EntityStoragePanel.vue'


// ===========================================================
// STORES
// ===========================================================

import {
  useEntityStore
} from '../../stores/EntityStore'

import {
  useEntityTypeStore
} from '../../stores/EntityTypeStore'

import {
  useUserStore
} from '../../stores/UserStore'


// ===========================================================
// SERVICES
// ===========================================================

import {
  tdc
} from '../../services/translation'


// ===========================================================
// ROUTE
// ===========================================================

const route = useRoute()
const router = useRouter()


// ===========================================================
// STORES
// ===========================================================

const Entity = useEntityStore()

const EntityType = useEntityTypeStore()

const User = useUserStore()


// ===========================================================
// STATE
// ===========================================================

const ready = ref(false)

const openApps = ref(false)

const openModels = ref(false)

const openGroups = ref(false)

const openNotificationCredentials = ref(false)


// ===========================================================
// ENTITY TYPE ID
// ===========================================================

// Mesma resolução (id/{value}/id-cru) já usada por loadEntityType() -
// EntityAppsDialog/EntityModelsDialog precisam do id do EntityType
// para saberem que apps/models a Entity pode escolher (EntityTypeApp/
// EntityTypeModel), nunca o universo global.
const entityTypeId = computed(() => {
  const entityTypeRef = Entity.form?.entity_type
  return entityTypeRef?.id || entityTypeRef?.value || entityTypeRef || null
})


// ===========================================================
// IGNORE FIELDS
// ===========================================================

const ignoreFields = [

  'id',

  'created_at',

  'updated_at',

  'created_by',

  'updated_by',

  'deleted_at'

]


// ===========================================================
// PERMISSIONS
// ===========================================================

function canDo(perm) {

  if (!perm) {
    return true
  }

  return true

}


// ===========================================================
// LOAD ENTITY
// ===========================================================

async function load(id) {

  if (!id) {

    Entity.resetForm?.()

    return

  }


  // =========================================================
  // EVITA REQUEST DUPLICADO
  // =========================================================

  if (
    String(Entity.row?.id)
    ===
    String(id)
  ) {

    Entity.form = Entity.row

    return

  }


  // =========================================================
  // LOAD
  // =========================================================

  Entity.row =
    await Entity.getById(id)


  Entity.form =
    Entity.row

}


// ===========================================================
// LOAD ENTITY TYPE
// ===========================================================

async function loadEntityType() {

  const entityTypeRef =
    Entity.form?.entity_type


  const entityTypeId =
    entityTypeRef?.id
    ||
    entityTypeRef?.value
    ||
    entityTypeRef


  if (!entityTypeId) {
    return
  }


  // =========================================================
  // SE JÁ ESTIVER CARREGADO
  // =========================================================

  if (
    String(EntityType.row?.id)
    ===
    String(entityTypeId)
  ) {
    return
  }


  await EntityType.getById(
    entityTypeId
  )

}


// ===========================================================
// THEME (its own page, not a dialog of this one)
// ===========================================================

function openThemeStudio() {

  if (!Entity.form?.id) {
    return
  }

  router.push({
    name: 'appearance_entity',
    params: { id: Entity.form.id }
  })

}


// ===========================================================
// INIT
// ===========================================================

async function init() {

  try {

    ready.value =
      false


    // =======================================================
    // STORE INIT
    // =======================================================

    await Entity.init()


    // =======================================================
    // ENTITY
    // =======================================================

    const id =
      route.params.id


    await load(id)


    // =======================================================
    // ENTITY TYPE
    // =======================================================

    await loadEntityType()

  }

  catch (err) {

    console.error(
      'Error initializing page:',
      err
    )

  }

  finally {

    // the form only renders once the entity is loaded (no empty flash, no
    // right panel appearing later); a failed load still shows the page
    ready.value =
      true

  }

}


// ===========================================================
// WATCH ROUTE
// ===========================================================

watch(

  () =>
    route.params.id,

  async (id) => {

    if (!id) {
      return
    }


    await load(id)

    await loadEntityType()

  }

)


// ===========================================================
// FORM SAVED
// ===========================================================

function onSaved(res) {

  if (res) {

    Entity.row =
      res

    Entity.form =
      res

  }

}


// ===========================================================
// LIFECYCLE
// ===========================================================

onMounted(init)

</script>