<template>
  <q-page class="q-pa-sm">
    <q-tabs v-model="tab" dense align="left" class="text-primary">
      <q-tab name="menus" :label="tdc('Menus')" />
      <q-tab name="items" :label="tdc('Menu items')" />
    </q-tabs>
    <q-separator />
    <q-tab-panels v-model="tab" animated>
      <q-tab-panel name="menus" class="q-pa-none">
        <AutoCrud app="menu" model="Menu" :can="User.can"
          :ignoreFields="ignoreFields" />
      </q-tab-panel>
      <q-tab-panel name="items" class="q-pa-none">
        <AutoCrud app="menu" model="MenuItem" :can="User.can"
          :ignoreFields="ignoreFields" />
      </q-tab-panel>
    </q-tab-panels>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import AutoCrud from '../../components/auto/AutoCrud.vue'
import { useUserStore } from '../../stores/UserStore'
import { tdc } from '../../services/translation'

const User = useUserStore()
const tab = ref('menus')
const ignoreFields = ['created_at', 'updated_at', 'created_by', 'updated_by', 'deleted_at']
</script>
