<script setup>
import { useUserStore } from '../../../stores/UserStore'
import { useEntityTypeStore } from '../../../stores/EntityTypeStore'
import { useEntityStore } from '../../../stores/EntityStore'
import { useThemeStore } from '../../../stores/ThemeStore'
import { useLayoutSettingStore } from '../../../stores/LayoutSettingStore'
import ThemeStudioEngine from '../../theme/ThemeStudioEngine.vue'

// Appearance of the signed-in user (section "appearance" of the account page).
// The same theme studio the Entity and EntityType screens use, at the "user"
// level: the user's own theme choice over the Entity's and EntityType's.
const Session = useUserStore()
const EntityType = useEntityTypeStore()
const Entity = useEntityStore()
const Theme = useThemeStore()
const LayoutSetting = useLayoutSettingStore()
</script>

<template>
  <ThemeStudioEngine
    scope="user"
    :entity-type="EntityType.row"
    :entity="Session.Entity"
    :user="Session.data"
    :entity-type-store="EntityType"
    :entity-store="Entity"
    :user-store="Session"
    :themes="Theme.rows"
    :layouts="LayoutSetting.rows"
  />
</template>
