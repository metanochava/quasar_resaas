<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'

import ThemeStudioEngine from '../../components/theme/ThemeStudioEngine.vue'
import { useUserStore } from '../../stores/UserStore'
import { useEntityStore } from '../../stores/EntityStore'
import { useEntityTypeStore } from '../../stores/EntityTypeStore'
import { useThemeStore } from '../../stores/ThemeStore'
import { useLayoutSettingStore } from '../../stores/LayoutSettingStore'

// Route "appearance_entity" (/appearance_entity/:id): the theme of one Entity,
// the same studio the Entity edit page opens, on its own page. The Entity's
// EntityType is loaded too, because the studio resolves the levels from it.
const route = useRoute()
const User = useUserStore()
const Entity = useEntityStore()
const EntityType = useEntityTypeStore()
const Theme = useThemeStore()
const LayoutSetting = useLayoutSettingStore()

const ready = ref(false)

async function load(id) {
  ready.value = false
  if (!id) return

  Entity.row = await Entity.getById(id)

  const typeRef = Entity.row?.entity_type
  const typeId = typeRef?.id || typeRef?.value || typeRef
  if (typeId) await EntityType.getById(typeId)

  ready.value = true
}

onMounted(() => load(route.params.id))
watch(() => route.params.id, (id) => load(id))
</script>

<template>
  <div class="q-pa-md">
    <div v-if="!ready" class="flex flex-center q-pa-xl">
      <q-spinner size="40px" />
    </div>
    <ThemeStudioEngine
      v-else
      scope="entity"
      :entity-type="EntityType.row"
      :entity="Entity.row"
      :user="User.data"
      :entity-type-store="EntityType"
      :entity-store="Entity"
      :user-store="User"
      :themes="Theme.rows"
      :layouts="LayoutSetting.rows"
    />
  </div>
</template>
