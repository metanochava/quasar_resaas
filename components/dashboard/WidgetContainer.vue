<script setup>
import { computed, ref, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { tdc } from '../../services/translation'
import { useDashboardStore } from '../../stores/DashboardStore'
import { resolveDashboardAction } from '../../services/dashboardActions'
import { resolveWidgetComponent } from './registry'
import WidgetLoading from './WidgetLoading.vue'
import WidgetEmpty from './WidgetEmpty.vue'
import WidgetError from './WidgetError.vue'
import WidgetFilters from './WidgetFilters.vue'

// `widget` gives the card its title and size. `tabs` (DashboardRenderer): the
// widgets sharing the card, itself included; one is shown at a time.
const props = defineProps({
  widget: { type: Object, required: true },
  tabs: { type: Array, default: () => [] },
})

const Dashboard = useDashboardStore()
const router = useRouter()

// a tab whose data says `hidden` is a service this Entity does not have
const shownTabs = computed(() =>
  props.tabs.filter((w) => !Dashboard.getWidgetData(w.name)?.data?.hidden)
)
const tab = ref(props.widget.name)
const current = computed(() =>
  shownTabs.value.find((w) => w.name === tab.value) || shownTabs.value[0] || props.widget
)
const tabCount = (w) => Dashboard.getWidgetData(w.name)?.data?.pagination?.count || 0

const colClasses = computed(() => {
  const cols = props.widget.cols || {}
  const classes = []
  for (const [breakpoint, size] of Object.entries(cols)) {
    classes.push(breakpoint === 'xs' ? `col-12 col-sm-${cols.sm ?? size}` : `col-${breakpoint}-${size}`)
  }
  return classes.length ? classes.join(' ') : 'col-12 col-md-6'
})

const loading = computed(() => Dashboard.isWidgetLoading(current.value.name))
const error = computed(() => Dashboard.getWidgetError(current.value.name))
const response = computed(() => Dashboard.getWidgetData(current.value.name))
const data = computed(() => response.value?.data ?? null)

const isEmpty = computed(() => {
  if (!data.value) return true
  if (Array.isArray(data.value)) return data.value.length === 0
  if ('value' in data.value) return data.value.value === null || data.value.value === undefined
  if ('rows' in data.value) return (data.value.rows || []).length === 0
  if ('items' in data.value) return (data.value.items || []).length === 0
  if ('series' in data.value) return !(data.value.series || []).some((s) => (s.data || []).length)
  if ('events' in data.value) return (data.value.events || []).length === 0
  return false
})

const component = computed(() => resolveWidgetComponent(current.value.type))

function reload() {
  Dashboard.reloadWidget(current.value.name)
}

const fullscreen = ref(false)

function runAction(action) {
  resolveDashboardAction(action, {
    router,
    context: data.value,
    onRefresh: reload,
    onChanged: () => Dashboard.loadAllWidgets(),
    onFullscreen: () => { fullscreen.value = true },
  })
}

// A header button with a `dblclick_action`: one click runs the action, a
// double click runs the dblclick_action instead. The single click waits
// DBLCLICK_MS first, or a double click would also run it (twice).
const DBLCLICK_MS = 250
let clickTimer = null

function clickAction(action) {
  if (!action.dblclick_action) return runAction(action)
  clearTimeout(clickTimer)
  clickTimer = setTimeout(() => { clickTimer = null; runAction(action) }, DBLCLICK_MS)
}

function dblclickAction(action) {
  if (!action.dblclick_action) return
  clearTimeout(clickTimer)
  clickTimer = null
  runAction(action.dblclick_action)
}

onBeforeUnmount(() => clearTimeout(clickTimer))

const hasPrimaryAction = computed(() => !!current.value.primary_action)

function onPrimaryAction() {
  if (hasPrimaryAction.value) runAction(current.value.primary_action)
}
</script>

<template>
  <div :class="colClasses">
    <s-card flat bordered class="full-height dashboard-widget">
      <q-card-section class="row items-center justify-between q-pb-none">
        <div
          :class="{ 'cursor-pointer': hasPrimaryAction }"
          class="row items-center q-gutter-x-xs"
          @click="onPrimaryAction"
        >
          <div>
            <div class="text-subtitle2 text-weight-medium">{{ tdc(widget.label) }}</div>
            <div v-if="widget.subtitle" class="text-caption text-grey-6">{{ tdc(widget.subtitle) }}</div>
          </div>
          <q-icon v-if="current.tooltip" name="info" size="16px" color="grey-6">
            <s-tooltip>{{ tdc(current.tooltip) }}</s-tooltip>
          </q-icon>
        </div>

        <div class="row items-center no-wrap">
          <s-btn
            v-for="action in current.actions || []" :key="action.name"
            flat round size="md"
            :color="action.color || 'primary'"
            :icon="action.icon || 'more_horiz'"
            :data-test="`widget-action-${action.name}`"
            @click="clickAction(action)"
            @dblclick="dblclickAction(action)"
          >
            <s-tooltip v-if="action.tooltip">{{ tdc(action.tooltip) }}</s-tooltip>
          </s-btn>
          <s-btn flat round size="md" icon="refresh" :disable="loading" @click="reload">
            <s-tooltip>{{ tdc('Refresh') }}</s-tooltip>
          </s-btn>
        </div>
      </q-card-section>

      <q-card-section>
        <q-tabs
          v-if="shownTabs.length > 1"
          :model-value="current.name"
          dense no-caps inline-label outside-arrows mobile-arrows align="left"
          active-color="primary" indicator-color="primary" class="q-mb-sm"
          @update:model-value="tab = $event"
        >
          <q-tab
            v-for="w in shownTabs" :key="w.name" :name="w.name"
            :label="tdc(w.tab_label || w.label)" :data-test="`widget-tab-${w.name}`"
          >
            <q-badge v-if="tabCount(w)" rounded color="primary" class="q-ml-xs">{{ tabCount(w) }}</q-badge>
          </q-tab>
        </q-tabs>

        <WidgetFilters :key="current.name" :widget="current" />

        <WidgetLoading v-if="loading && !data" />

        <WidgetError v-else-if="error" :error="error" @retry="reload" />

        <template v-else-if="!component">
          <WidgetEmpty :label="`Unsupported widget type: ${current.type}`" />
        </template>

        <WidgetEmpty v-else-if="isEmpty" />

        <component
          :is="component"
          v-else
          :key="current.name"
          :widget="current"
          :data="data"
          :loading="loading"
        />
      </q-card-section>
    </s-card>

    <q-dialog v-model="fullscreen" maximized>
      <s-modal-card :title="tdc(current.label)" icon="dashboard" fullscreen>
        <component
          v-if="component && !isEmpty"
          :is="component"
          :widget="current"
          :data="data"
          :loading="loading"
        />
        <WidgetEmpty v-else />
      </s-modal-card>
    </q-dialog>
  </div>
</template>

<style scoped>
.dashboard-widget {
  height: 100%;
}
</style>
