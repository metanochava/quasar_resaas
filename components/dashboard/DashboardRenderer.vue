<script setup>
import { computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { tdc } from '../../services/translation'
import { useDashboardStore } from '../../stores/DashboardStore'
import { useUserStore } from '../../stores/UserStore'
import DashboardHeader from './DashboardHeader.vue'
import DashboardFilters from './DashboardFilters.vue'
import WidgetContainer from './WidgetContainer.vue'
import DashboardDialogHost from './DashboardDialogHost.vue'

// Ponto de entrada único do motor - não conhece 'saude', 'hr', 'demo'
// nem nenhum módulo de negócio: só sabe pedir um dashboard pelo nome
// e desenhar os widgets que vierem já autorizados do backend.

const props = defineProps({
  name: { type: String, default: null },
})

const route = useRoute()
const Dashboard = useDashboardStore()
const User = useUserStore()

const dashboardName = computed(() =>
  props.name || route.params.dashboardName || route.meta?.dashboardName
)

const gutterClass = computed(() => {
  const gap = Dashboard.dashboard?.layout?.gap || 'md'
  return `q-col-gutter-${gap}`
})

// A widget with `tab_of: <host name>` is drawn as another tab of the host's
// card, not as a card of its own. Without the host (the user may not see it)
// the first of its tabs takes its place.
const cards = computed(() => {
  const byHost = new Map()
  for (const widget of sortedWidgets.value) {
    const host = widget.tab_of || widget.name
    if (!byHost.has(host)) byHost.set(host, [])
    byHost.get(host)[widget.tab_of ? 'push' : 'unshift'](widget)
  }
  return [...byHost.values()].map((tabs) => ({ widget: tabs[0], tabs }))
})

const sortedWidgets = computed(() =>
  [...(Dashboard.dashboard?.widgets || [])].sort(
    (a, b) => (a.order ?? 999) - (b.order ?? 999)
  )
)

async function load() {
  // no session (e.g. re-rendered while logout() ends it): nothing to load
  if (!dashboardName.value || !User.hasSession()) return

  Dashboard.reset()
  Dashboard.restoreFiltersFromQuery(route.query)

  await Dashboard.loadDashboard(dashboardName.value)
  if (Dashboard.dashboard) {
    await Dashboard.loadAllWidgets()
    Dashboard.startAutoRefresh()
  }
}

watch(dashboardName, load)

// DashboardDetailAPIView/widget endpoints filter by
// DashboardPermissionService against the CURRENT effective Group's
// permissions - switching profile via GroupSelector.vue's
// Group.select() changes User.Group without navigating away from
// here, so the config/widgets already shown must be reloaded too, not
// just re-fetched from scratch on a fresh mount.
//
// Watching User.Group?.id directly fires too early: Group.select() ->
// User.selectContext() sets User.Group synchronously FIRST, then only
// afterwards awaits refreshResaasContext() -> createResaasContext(),
// which POSTs resaas/context/ and only once THAT resolves calls
// setResaasContext() (services/tenantContext.js) to write the new
// signed token services/api.js's request interceptor actually reads
// (X-RESAAS-Context header) for every subsequent request. Firing load()
// on the Group?.id change would send its requests with the OLD
// context - watch User.ResaasContext (the token itself) instead, so
// load() only runs once the new context is the one actually sent.
// logout() clears the token (null): the session is gone, nothing to reload
watch(() => User.ResaasContext, (token) => { if (token) load() })

// refreshResaasContext() runs FIRST and is awaited - needed here too
// (not just HomeDashboards.vue's own): this component is also used
// standalone on its own dashboard routes (dashboardName from
// route.params/route.meta, no parent already doing this), and
// services/api.js's own interceptor-level auto-refresh only covers a
// context that's EXPIRED (ResaasContextService.decode() 403ing with
// "RESAAS context has expired.") - a MISSING context (never
// established yet, e.g. right after a hard reload before anything set
// it) 403s differently and isn't retried automatically at all.
//
// UserStore.refreshResaasContext() itself is deduped (module-level
// promise, shared with services/api.js's interceptor) specifically so
// this and HomeDashboards.vue's OWN call collapse into ONE real
// request/token instead of each issuing its own fresh (differently-
// signed every time) token - that used to change User.ResaasContext
// repeatedly, cascading through every watch(User.ResaasContext) in both
// files and causing a burst of duplicate loads.
onMounted(async () => {
  // await User.refreasshResaasContext()
  await load()
})
onUnmounted(() => Dashboard.reset())
</script>

<template>
  <!-- a block, not a q-page: it is rendered INSIDE a route's q-page (a nested
       q-page takes the window height again and the empty page scrolls) -->
  <div class="q-pa-sm">
    <div v-if="Dashboard.dashboardLoading" class="flex flex-center q-pa-xl">
      <q-spinner :color="$q.dark.isActive ? 'white' : 'primary'" size="48px" />
    </div>

    <div v-else-if="Dashboard.dashboardError" class="column flex-center q-pa-xl text-negative">
      <q-icon name="error_outline" size="32px" />
      <div class="text-body2 q-mt-sm">{{ Dashboard.dashboardError.message }}</div>
    </div>

    <template v-else-if="Dashboard.dashboard">
      <DashboardHeader />
      <DashboardFilters />

      <div v-if="sortedWidgets.length" class="row" :class="gutterClass">
        <WidgetContainer
          v-for="card in cards" :key="card.widget.name"
          :widget="card.widget" :tabs="card.tabs"
        />
      </div>

      <div v-else class="text-caption text-grey-6 q-pa-md">
        {{ tdc('No widgets available') }}
      </div>

      <DashboardDialogHost />
    </template>
  </div>
</template>
