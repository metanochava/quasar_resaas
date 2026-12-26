import './css/theme_engine.css'


// =========================================================
// ROUTERS
// =========================================================

export * from './router/restRoutes.js'
export * from './router/authRoutes.js'
export * from './router/docsRoutes.js'
export * from './services/printing.js'
export * from './router/authGuard.js'
export * from './router/chunkReload.js'


// =========================================================
// COMPOSABLES
// =========================================================

export * from './composables/useResaas.js'
export * from './composables/usePersonIntake.js'
export * from './composables/useRelationSearch.js'
export * from './composables/useUserGroups.js'
export * from './composables/useBrandIcon.js'
export * from './composables/useRouteScroll.js'

// Form Engine (saas/core/forms): the renderer, its component registry and the
// helpers shared with the backend's rules (conditions, validation, Schema 1.0)
export { default as DynamicForm } from './components/forms/DynamicForm.vue'
export { registerFormComponent, unregisterFormComponent, resolveFormComponent, formComponentNames } from './components/forms/registry.js'
export { evaluateCondition } from './utils/formConditions.js'
export { validateData, definitionFromSchema, applySchema, fillEndpoint } from './utils/formDefinition.js'


// =========================================================
// STORES
// =========================================================

export * from './stores/UserStore.js'
export * from './stores/EntityStore.js'
export * from './stores/EntityTypeStore.js'
export * from './stores/BranchStore.js'
export * from './stores/MenuStore.js'
export * from './stores/PersonStore.js'
export * from './stores/PersonContactStore.js'
export * from './stores/DocumentStore.js'
export * from './stores/DocumentTypeStore.js'

export * from './stores/ThemeStore.js'
export * from './stores/LayoutSettingStore.js'

export * from './stores/ActionStore.js'
export * from './stores/AlertStore.js'
export * from './stores/GroupStore.js'
export * from './stores/LanguageStore.js'
export * from './stores/LoadStore.js'
export * from './stores/PermissionStore.js'
export * from './stores/DashboardStore.js'
export * from './stores/EntitlementStore.js'
export * from './stores/QueueStore.js'


// =========================================================
// BASE
// =========================================================

export * from './base/base_store.js'
export { registerDashboardDialog, openDashboardDialog, closeDashboardDialog } from './services/dashboardDialogs.js'
export { clearPersistedStates, isStorageAvailable, getUserPreference, setUserPreference } from './base/persistence.js'


// =========================================================
// UTILS
// =========================================================

export * from './utils/autoForm.js'

export * from './utils/json.js'
export * from './utils/text.js'
export * from './utils/profile.js'
export * from './utils/schema.js'
export * from './utils/fileKind.js'
export * from './utils/dateFormat.js'
export * from './utils/display.js'
export * from './utils/status.js'
export * from './utils/pdfFile.js'
export * from './utils/payload.js'
export * from './utils/groupLabel.js'
export * from './utils/chartTheme.js'
// Named (not `export *`): `parseFieldErrors`/`buildErrorMessage` are already
// re-exported via `./boot/alerts.js` below - a second `export *` for the same
// names here would make both ambiguous and silently drop them from the
// package's namespace. `errorMessage`/`errorCode` are the funnel documented
// for reading a failed request's message/code (CLAUDE.md "Errors and alerts").
export { errorMessage, errorCode } from './utils/apiContract.js'
export * from './services/pageTitle.js'


// =========================================================
// SERVICES
// =========================================================

// API
export * from './services/api.js'

// App
export * from './services/app.js'

// Base
export * from './services/base.js'

// Data
export * from './services/data.js'

// Storage
export * from './services/storage.js'

// Translation
export * from './services/translation.js'
export { sDialog } from './services/dialog.js'

// Theme (compat: setSettings) + utilitários organizados em ../theme/
export * from './services/theme.js'

export {
  resolveEffectiveConfig,
  EFFECTIVE_CONFIG_FIELDS,
  surfaceToStyle,
  surfaceOverlayStyle,
  surfaceIcon,
  surfacesToMap,
  surfacesToList,
  applyTheme,
  applyLayout,
  applyTypography,
  applyAnimation,
} from './theme/index.js'

// Routing
export * from './services/routing.js'

// Token
export * from './services/token.js'

// Tenant context
export * from './services/tenantContext.js'


// =========================================================
// BOOT
// =========================================================

export * from './boot/alerts.js'


// =========================================================
// COMPONENTS / LAYOUTS
// =========================================================

export { default as Components } from './boot/components.js'

// Components also usable by name in an application's own pages (they are
// registered globally too, as s-form-two / s-auto-crud)
export { default as FormTwo } from './components/auto/FormTwo.vue'
export { default as AutoCrud } from './components/auto/AutoCrud.vue'
export { default as PersonProfilePanel } from './components/person/PersonProfilePanel.vue'
export { default as FilePreviewCard } from './components/engine/FilePreviewCard.vue'


export {
  registerEntityTypeSite,
  getEntityTypeSite,
  registerEntityTypeSiteContent,
  getEntityTypeSiteContent,
  clearEntityTypeSites
} from "./services/entityTypeSites"

export { entityTypeKey, findEntityType, entityTypeUrl } from "./utils/entityTypeHost"

export {
  registerDashboard,
  registerDashboards,
  getDashboards,
  clearDashboards
} from "./services/dashboardRegistry"

export {
  default as MainLayout
} from './layouts/MainLayout.vue'

// the area where a layout renders its routes (also <s-route-scroll>)
export {
  default as RouteScroll
} from './components/layout/RouteScroll.vue'

export {
  default as AuthLayout
} from './layouts/AuthLayout.vue'

export {
  default as PrintButton
} from './components/print/PrintButton.vue'
export {
  default as PrintDialog
} from './components/print/PrintDialog.vue'

export {
  default as CrudPage
} from './pages/CrudPage.vue'

export {
  default as DashboardRenderer
} from './components/dashboard/DashboardRenderer.vue'

export {
  default as HomeDashboards
} from './components/dashboard/HomeDashboards.vue'

export {
  ThemeStudioEngine,
  VisualAreaEditor,
  ColorField,
  GradientBuilder,
} from './components/theme/index.js'

export {
  widgetComponents,
  registerWidgetType,
  resolveWidgetComponent,
} from './components/dashboard/registry.js'

export {
  resolveDashboardAction,
  registerActionHandler,
  resolveTemplate,
  actionApplies,
} from './services/dashboardActions.js'


export {
  default as firebase,
  initFirebase,
  getFirebase
} from './firebase/index.js'

