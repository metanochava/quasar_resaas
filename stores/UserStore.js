
import { errorCode, errorMessage } from '../utils/apiContract'
import { hasSessionToken, cookieSessionLive, canRefresh } from '../services/sessionToken'
import { groupLabel } from '../utils/groupLabel'
import { getStorage, setStorage, deleteStorage } from '../services/storage'
import { HTTPAuth, HTTPClient, url } from '../services/api'
import { signOutHereRequest, signOutRequest, ssoEnabled } from '../services/sso'
import { useLanguageStore } from  './LanguageStore'
import { useDashboardStore } from './DashboardStore'

import { createBaseStore } from '../base/base_store'
import { clearPersistedStates } from '../base/persistence'
import { setSettings } from '../services/theme'
import { JSONSafeParse } from '../utils/json'

import { createResaasContext,  clearResaasContext, getResaasContext } from '../services/tenantContext'
import { shared, forgetShared } from '../utils/sharedRequest'

// Proactive renewal: the access token is short-lived, so it is renewed a
// minute before its "exp" (from the refresh token, as the session already
// does on a 401). One timer per browser tab; it is re-armed after each renewal
// and cancelled on logout. A failed renewal here is not a logout: the 401
// handler in services/api.js still decides, on the next request.
const PROACTIVE_REFRESH_MARGIN_MS = 60 * 1000
const PROACTIVE_REFRESH_MIN_MS = 5 * 1000
let proactiveRefreshTimer = null

function cancelProactiveRefresh() {
  if (proactiveRefreshTimer) clearTimeout(proactiveRefreshTimer)
  proactiveRefreshTimer = null
}

function accessExpiryMs(access) {
  try {
    const payload = JSON.parse(atob(String(access).split('.')[1]))
    return payload.exp ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

function scheduleProactiveRefresh(store, access) {
  cancelProactiveRefresh()
  const expiry = accessExpiryMs(access)
  if (!expiry) return
  const delay = Math.max(expiry - Date.now() - PROACTIVE_REFRESH_MARGIN_MS, PROACTIVE_REFRESH_MIN_MS)
  proactiveRefreshTimer = setTimeout(async () => {
    proactiveRefreshTimer = null
    if (!store.access || !canRefresh()) return
    try {
      await store.refreshToken()
    } catch {
      // the next request's 401 decides (refresh, then logout if it is really gone)
    }
  }, delay)
}

// Module-level (not store state - a Promise isn't serializable/reactive
// state anyway), shared across every call regardless of which component
// triggers it. Several independent boot-time call sites (MainLayout.vue,
// HomeDashboards.vue, DashboardRenderer.vue) each legitimately need to
// AWAIT a fresh context before their own fetch - but every call to
// createResaasContext() issues a genuinely fresh, differently-signed
// token even for the identical entity/branch/group, so without this
// dedup each independent caller changed `this.ResaasContext` again,
// which re-triggered every OTHER component's own
// watch(() => User.ResaasContext, ...) (a real, pre-existing pattern for
// the "switch profile mid-session" case) - a cascade of duplicate
// dashboard loads a user saw as "a loop". Same dedup pattern
// services/api.js's own response interceptor already uses locally for
// its 403-"context expired"-retry - shared here so BOTH that interceptor
// and any component calling this method directly collapse into the same
// in-flight request.
let resaasContextRefreshPromise = null

// The backend refuses to issue a context for a selection the user may not
// use: 403 (no access to that Entity/Branch/Group) or 400 (it no longer
// exists). A network error or a 5xx says nothing about the selection.
function isRefusedSelection(error) {
  const status = error?.response?.status
  return status === 400 || status === 403
}

// One in-flight context request shared by every caller (see above). A
// refused selection (e.g. the Entity kept by a previous logout that this
// user does not belong to) is discarded instead of being retried forever:
// the user picks an allowed one.
function issueResaasContext(User) {
  if (!resaasContextRefreshPromise) {
    resaasContextRefreshPromise = createResaasContext({
      entity: User.Entity,
      branch: User.Branch,
      group: User.Group,
      user: User.data
    })
      .catch(error => {
        if (isRefusedSelection(error)) User.discardContextSelection()
        throw error
      })
      .finally(() => { resaasContextRefreshPromise = null })
  }
  return resaasContextRefreshPromise
}





export const useUserStore = createBaseStore(
  'user',
  {
    app: 'useraccess',
    model: 'User'
  },
  {
  state: () => ({
    data: null,
    // true once /me/ answered in this page load; false when data came from
    // localStorage (loadFromStorage), whose ui_config may be out of date
    meFresh: false,
    ResaasContext: null,
    Language: {},
    EntityTypes: [],
    EntityType: {},
    Entitys: [],
    Entity: null,
    EntityModelos: [],
    EntityApps: [],
    Branchs: [],
    Branch: null,
    Groups: [],
    Group: {id: 1,  name: 'Gest' },
    Menus: [],
    search: '',
    AllMenus: [],
    // the phone bottom tabs of the CURRENT profile (users/{id}/mobile_tabs/:
    // filtered by the backend - permissions, active modules, entitlements)
    MobileTabs: [],
    // ThemeStudio: the entity-wide layout/branding modal. The user's own
    // account (profile/security) is no longer a modal: it is the page behind
    // the route "account" (pages/user/UserAccountPage.vue).
    ThemeStudio: false,
    Permissions: new Set(),
    access: null,
    refresh: null,
    LeftTop: true,
    RightTop: true,
    LeftMenu: true,
    isLogin: false,
    isLogout: false,
    manterLogado: false,
    redirect: '',
    loginMsg: '',
    loginDetail: '',
    // a pending SECOND step of the sign-in, never persisted: { kind: 'code' |
    // 'setup', challenge } - the signed, 5-minute proof that the password
    // step succeeded. It is not a session and grants nothing on its own.
    twoFactorStep: null,
    loading: false,

    Theme: {},
    AnimationSettings: {},
    Typography: {},
    LayoutSettings: {},












    // Not loged this group .......................................
    groups: [],
    selectedGroups: [],
    loadingGroups: false,
    groupSearch: '',
    groupFilter: 'all', // all | active | inactive
    // Not loged this group .......................................

    defaultprofile:  "https://cdn-icons-png.flaticon.com/512/149/149071.png",

  }),

  getters: {
    hasGroup: (state) => (id) => {
      return state.selectedGroups.some(g => g.id === id)
    },
    filteredGroups(state) {
      const search = (state.groupSearch || '').toLowerCase()

      return state.groups.filter(group => {
        // raw name AND the translated one, so a user can search in their language
        const name = `${group.name || ''} ${groupLabel(group)}`.toLowerCase()
        const active = state.selectedGroups.some(g => g.id === group.id)

        const matchSearch = !search || name.includes(search)

        const matchFilter =
          state.groupFilter === 'all' ||
          (state.groupFilter === 'active' && active) ||
          (state.groupFilter === 'inactive' && !active)

        return matchSearch && matchFilter
      })
    },
    username: (state) => state.data?.username || "Guest",
    profile: (state) =>
      state.data?.profile?.url || state.defaultprofile,
    hasPermission: (state) => (perm) =>
      state.Permissions.has(String(perm).toLowerCase()),

    can: (state) => (perm) =>
      state.Permissions.has(String(perm).toLowerCase()),
    // Configuração efectiva User > Entity > EntityType. Preferido:
    // User.get_ui_config()/get_ui_sources() (django_resaas.saas.
    // models.user.py), já resolvidos e devolvidos por /api/me/ - ver
    // data/user/serializers/me.py's ui_config/ui_sources. state.Theme/
    // LayoutSettings/AnimationSettings/Typography (fetch por
    // EntityStore/EntityTypeStore.getLayoutSettings(), só Entity >
    // EntityType) ficam como fallback só até o primeiro /me/ com
    // contexto de tenant responder.
    ps: (state) => ({
      'theme': state.data?.ui_config?.theme || state.Theme,
      'layout': state.data?.ui_config?.layout || state.LayoutSettings,
      'animation': state.data?.ui_config?.animation || state.AnimationSettings,
      'typography': state.data?.ui_config?.typography || state.Typography,
      'layout_source': state.data?.ui_sources?.layout ?? null,
      'theme_source': state.data?.ui_sources?.theme ?? null,
      'typography_source': state.data?.ui_sources?.typography ?? null,
      'animation_source': state.data?.ui_sources?.animation ?? null,
    }),
  },



  actions: {
    // a session exists while an access token does (memory or storage).
    // Without one every authenticated request answers 401 - e.g. a
    // component that re-mounts or reacts while logout() tears the session
    // down must not ask for a context.
    // (the access token lives in memory only: after a reload a live refresh
    // token is the session until it mints the next access token)
    hasSession() {
      return hasSessionToken(this.access)
    },
    // for showing the signed-in UI (notifications, user menu, the site's
    // signed-in sections): signed in now, or a refresh token that can still
    // renew the session. A leftover expired or invalid token is not a session
    // (hasSession() above would say yes and show them on the login page).
    isSignedIn() {
      return Boolean(this.isLogin || !this.isTokenExpired(this.refresh || getStorage('l', 'refresh')) || cookieSessionLive())
    },
    async refreshResaasContext() {
      if (!this.Entity?.id || !this.hasSession()) {
        clearResaasContext()
        this.ResaasContext = null
        return null
      }

      const data = await issueResaasContext(this)

      // logout() ran while the request was in flight: the answer belongs to
      // a session that no longer exists
      if (!this.hasSession()) {
        clearResaasContext()
        this.ResaasContext = null
        return null
      }

      this.ResaasContext = data.token

      return data
    },
    // Silent, proactive renewal used by services/api.js shortly before the
    // token expires. Unlike refreshResaasContext() it deliberately does NOT
    // assign this.ResaasContext: that value is the trigger of several
    // watch(() => User.ResaasContext, ...) (dashboards reload on it), and a
    // background renewal must not make the page the user is on reload. The
    // API client reads the token from storage, which createResaasContext()
    // has already updated.
    async renewResaasContextQuietly() {
      if (!this.Entity?.id || !this.hasSession()) return null

      return issueResaasContext(this)
    },
    // Drops the selected Entity/Branch/Group (memory and localStorage) and the
    // context token. localStorage only ever held a preference: the backend
    // decides which tenant a user may use.
    discardContextSelection() {
      this.Entity = null
      this.Branch = null
      this.Group = null
      this.Branchs = []
      this.Groups = []
      this.ResaasContext = null
      clearResaasContext()
      for (const key of ['userEntity', 'userBranch', 'userGroup', 'userBranchs', 'userGroups']) {
        deleteStorage('l', key)
      }
    },
    async selectContext({ entity, branch = null, group = null }) {
      this.Entity = entity || null
      this.Branch = branch || null
      this.Group = group || null

      entity
        ? setStorage('l', 'userEntity', JSON.stringify(entity))
        : deleteStorage('l', 'userEntity')

      branch
        ? setStorage('l', 'userBranch', JSON.stringify(branch))
        : deleteStorage('l', 'userBranch')

      group
        ? setStorage('l', 'userGroup', JSON.stringify(group))
        : deleteStorage('l', 'userGroup')

      return this.refreshResaasContext()
    },
    async loadGroups(UserId) {
      try {
        const id = UserId || this.row?.id
        if (!id) return

        this.loadingGroups = true

        const [all, selected] = await Promise.all([
          HTTPAuth.get(url({
            type: 'u',
            url: `django_resaas/entitys/${this.Entity?.id}/groups/`
          })),
          HTTPAuth.get(url({
            type: 'u',
            url: `django_resaas/users/${id}/userGroups/`
          }))
        ])

        const merged = [
          ...(all.data || []),
          ...(selected.data || [])
        ]

        // remove duplicates by id
        this.groups = Object.values(
          merged.reduce((acc, g) => {
            acc[g.id] = g
            return acc
          }, {})
        ).sort((a, b) =>
          String(a.name || '').localeCompare(String(b.name || ''))
        )

        this.selectedGroups = selected.data || []

      } catch (e) {
        console.error('loadGroups error', e)
      } finally {
        this.loadingGroups = false
      }
    },


    async toggleGroup(group) {
      try {
        const id = this.row?.id
        if (!id) return

        const exists = this.hasGroup(group.id)
        const endpoint = exists ? 'removeGroup' : 'addGroup'

        await HTTPAuth.post(
          url({
            type: 'u',
            url: `django_resaas/users/${id}/${endpoint}/`
          }),
          { group: group.id }
        )

        if (!exists) {
          if (!this.hasGroup(group.id)) {
            this.selectedGroups = [...this.selectedGroups, group]
          }
        } else {
          this.selectedGroups = this.selectedGroups.filter(
            g => g.id !== group.id
          )
        }

      } catch (e) {
        console.error('toggleGroup error', e)
      }
    },
    async getMenus () {
      if (!this.data?.id) return
      // concurrent callers (group step, layout, header) share one request per profile
      const profile = `${this.data.id}:${this.Group?.id || ''}`
      await shared(`menus:${profile}`, () => HTTPAuth.get(url({ type: 'u', url: 'django_resaas/users/' + this.data.id + '/menus/', params: {} })))
        .then(res => {
          this.AllMenus = res.data
          this.Menus = this.AllMenus
        })
      // the same moment as the menus (a group / profile change refreshes both);
      // a failure only leaves the phone with the footer
      shared(`mobile_tabs:${profile}`, () => HTTPAuth.get(url({ type: 'u', url: 'django_resaas/users/' + this.data.id + '/mobile_tabs/', params: {} })))
        .then(res => { this.MobileTabs = Array.isArray(res.data) ? res.data : [] })
        .catch(() => { this.MobileTabs = [] })
    },

    // applies the EFFECTIVE look (User > Entity > EntityType, /me/'s
    // ui_config via the ps getter), falling back to the Entity's own settings
    // until /me/ answers - so a user's personal theme really colours the app
    setSettings(){
      const ps = this.ps
      setSettings(ps.theme || this.Theme, ps.layout || this.LayoutSettings, ps.typography || this.Typography, ps.animation || this.AnimationSettings)
    },
   
    isTokenExpired (token) {
      if (!token) return true
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        const now = Math.floor(Date.now() / 1000)
        return payload.exp < now
      } catch (e) {
        return true
      }
    },

    // the stored language sets the L header of every request: a language
    // without id (LanguageStore.current starts as {}) never replaces it
    setLanguage(language){
      if (!language?.id) return
      this.Language = language
      setStorage('l', 'userLang', JSON.stringify(language))
    },
    selectGroup(group){
      this.Group = group
    },

    // Troca menu_rtl (User > Entity > EntityType, ver
    // LayoutSetting.menu_rtl) - backend cria uma cópia pessoal do
    // LayoutSetting efectivo na primeira vez (preserva o resto da
    // configuração herdada) ou só alterna o campo se já existir um
    // override próprio (UserAPIView.toggle_menu_rtl). Nunca usar
    // UserThemeOverride nem uma variável local como fonte de verdade -
    // this.data (via /me/) é sempre reatribuído com a resposta.
    async toggleMenuRtl() {
      const rsp = await HTTPAuth.post(
        url({ type: 'u', url: 'django_resaas/users/toggle_menu_rtl/', params: {} })
      )

      this.data = { ...this.data, ...rsp.data }
      setStorage('l', 'user', JSON.stringify(this.data))

      return rsp
    },

    // Same mechanism as toggleMenuRtl() above, for sidebar_mini instead
    // (UserAPIView.toggle_sidebar_mini, shares the exact same
    // _toggle_personal_layout_field() helper server-side).
    async toggleSidebarMini() {
      const rsp = await HTTPAuth.post(
        url({ type: 'u', url: 'django_resaas/users/toggle_sidebar_mini/', params: {} })
      )

      this.data = { ...this.data, ...rsp.data }
      setStorage('l', 'user', JSON.stringify(this.data))

      return rsp
    },

    toggleThemeStudio(){
      this.ThemeStudio = !this.ThemeStudio
    },
    toggleLeftTop(){
      this.LeftTop = !this.LeftTop
      setStorage('l', 'left_top', this.LeftTop)
    },
    toggleRightTop(){
      this.RightTop = !this.RightTop
      setStorage('l', 'right_top', this.RightTop)
    },

    async login(data, q) {
      this.loading = true
      this.loginMsg  = ''
      this.loginDetail = ''
      this.access = ''
      const rsp = await HTTPClient.post(url({type: "u", url: "login/", params: {}}), data )
      .then(async res => {
        this.loading = false

        // A TEMPORARY password gets no session: the user must choose a
        // definitive one first (FormLogin.vue shows the change dialog and
        // calls changeTemporaryPassword()).
        if (res.data?.must_change_password) {
          this.loginMsg = 'must_change'
          return res
        }

        if (await this.continueSignIn(res.data)) return res
      }).catch(err => {
        this.loading = false
        this.loginMsg = 'error'

        // only the expired-temporary-password answer carries a message
        // worth showing instead of the generic one
        if (errorCode(err) === 'temporary_password_expired') {
          this.loginDetail = errorMessage(err)
        }
      })
      return rsp
    },

    // First-login step: prove the temporary password, choose the definitive
    // one; the answer carries the tokens, so the session starts right here.
    async changeTemporaryPassword({ identifier, password, newPassword }) {
      this.loading = true

      try {
        const res = await HTTPClient.post(
          url({ type: 'u', url: 'password/change/temporary/', params: {} }),
          { identifier, password, new_password: newPassword }
        )

        // the new password may still have to pass the second factor
        await this.continueSignIn(res.data)
        return res
      } finally {
        this.loading = false
      }
    },

    // The answer of a successful PASSWORD step: either a session, or - when
    // two-factor is active/required - a challenge and NO tokens. Returns true
    // when a second step is pending instead of a session.
    async continueSignIn(data) {
      if (data?.two_factor && data?.challenge) {
        this.twoFactorStep = {
          kind: data.two_factor === 'two_factor_setup_required' ? 'setup' : 'code',
          challenge: data.challenge
        }
        this.loginMsg = this.twoFactorStep.kind === 'setup' ? 'two_factor_setup' : 'two_factor'
        return true
      }

      this.twoFactorStep = null
      await this.startSession(data)
      return false
    },

    cancelTwoFactorStep() {
      this.twoFactorStep = null
      this.loginMsg = ''
    },

    // Second step with an authenticator code or a recovery code. A wrong code
    // rethrows (the caller shows the backend message) and keeps the step open.
    async verifyTwoFactorLogin(code) {
      if (!this.twoFactorStep) return

      this.loading = true

      try {
        const res = await HTTPClient.post(
          url({ type: 'u', url: 'login/two_factor/', params: {} }),
          { challenge: this.twoFactorStep.challenge, code }
        )

        this.twoFactorStep = null
        await this.startSession(res.data)
        return res
      } finally {
        this.loading = false
      }
    },

    // Forced enrolment (a REQUIRED policy) before the first session. The
    // secret/QR go straight to the caller - never into this store.
    async setupTwoFactorLogin() {
      const res = await HTTPClient.post(
        url({ type: 'u', url: 'login/two_factor/setup/', params: {} }),
        { challenge: this.twoFactorStep?.challenge }
      )

      return res.data
    },

    // Proving the first code. Returns { recovery_codes, session } WITHOUT
    // starting the session yet: the user has to see the recovery codes first,
    // then the caller runs startSession(session).
    async confirmTwoFactorLogin(code) {
      this.loading = true

      try {
        const res = await HTTPClient.post(
          url({ type: 'u', url: 'login/two_factor/setup/confirm/', params: {} }),
          { challenge: this.twoFactorStep?.challenge, code }
        )

        const { recovery_codes: recoveryCodes, ...session } = res.data
        this.twoFactorStep = null

        return { recovery_codes: recoveryCodes, session }
      } finally {
        this.loading = false
      }
    },

    async startSession(data) {
      this.data = data
      // the access token stays in memory; the refresh token is either in the
      // HttpOnly cookie (the API's own site: only until when it lives is kept)
      // or stored (services/sessionToken.js)
      this.access = data.tokens.access
      this.keepRefresh(data.tokens.refresh, data.refresh_cookie)
      scheduleProactiveRefresh(this, this.access)
      // "Keep me signed in" lives in the access/refresh tokens stored above
      // (loadFromStorage() refreshes them) - a password is NEVER written to
      // any storage. Older versions stored 'username'/'password' keys here
      // (nothing ever read them back): drop any leftovers on every login.
      deleteStorage('l', 'username')
      deleteStorage('l', 'password')
      this.loginMsg = 'good'
      this.isLogin = true
      // Vue watchers only fire on an actual value change - if
      // isLogout stayed 'true' from a previous session's logout,
      // the next logout()/401 setting it to 'true' again would be a
      // same-value no-op and HeaderUser.vue's watcher would never
      // fire, silently breaking the auto-redirect-to-login until a
      // full page reload. Reset it here so it can flip again.
      this.isLogout = false
      await this.me()
    },

    async me() {
      // concurrent callers (login boot, layouts, entity step) share one request
      const rsp = await shared('me', () => HTTPAuth.get(url({type: "u", url: "me/", params: {}}) ))

      this.data = rsp.data
      this.meFresh = true
      const Language = useLanguageStore()
      setStorage('l', 'user', JSON.stringify(rsp.data),  365)
      if (rsp.data.language) Language.change(rsp.data.language)
      return rsp
    },

    // The refresh token ROTATES (django_resaas session_service): each refresh
    // answers a new one, kept here. The tabs of a browser share the stored
    // token, so a tab uses the one another tab already rotated - and, when
    // its refresh lost the race to another tab, retries once with that one.
    async refreshToken() {
      const send = (refresh) => HTTPClient.post(url({type: "u", url: "refresh_token/", params: {}}), { refresh })

      const stored = getStorage('l', 'refresh')
      if (stored && stored !== this.refresh) this.refresh = stored

      const used = this.refresh
      let rsp
      try {
        rsp = await send(used)
      } catch (error) {
        const latest = getStorage('l', 'refresh')
        if (latest && latest !== used) {
          this.refresh = latest
          rsp = await send(latest)
        } else if (!used && cookieSessionLive()) {
          // the HttpOnly cookie: another tab rotated it a moment ago - the
          // browser already holds the new one, try once more
          await new Promise(resolve => setTimeout(resolve, 300))
          rsp = await send(null)
        } else {
          throw error
        }
      }

      this.access = rsp.data.access
      this.keepRefresh(rsp.data.refresh, rsp.data.refresh_cookie)
      scheduleProactiveRefresh(this, this.access)
      return rsp
    },

    // The browser may already be signed in on a sibling site (*.mytech.co.mz
    // share the API's HttpOnly session cookie - services/sessionSite.js): a
    // refresh in the background finds out, without leaving the page. True
    // when it started this tab's session.
    async resumeFromCookie() {
      try {
        const rsp = await HTTPClient.post(url({ type: 'u', url: 'refresh_token/', params: {} }), {}, { silent: true })
        if (!rsp.data?.access) return false
        this.access = rsp.data.access
        this.keepRefresh(rsp.data.refresh, rsp.data.refresh_cookie)
        scheduleProactiveRefresh(this, this.access)
        await this.me()
        if (!this.data?.id) return false
        this.loginMsg = 'good'
        this.isLogout = false
        this.isLogin = true
        return true
      } catch {
        return false
      }
    },

    // where the session's refresh token lives: in the body -> stored; in the
    // HttpOnly cookie -> nothing readable is stored, only until when it lives
    keepRefresh(refresh, cookie) {
      if (refresh) {
        this.refresh = refresh
        setStorage('l', 'refresh', refresh, 365)
        deleteStorage('l', 'refreshUntil')
      } else if (cookie?.expires_at) {
        this.refresh = null
        deleteStorage('l', 'refresh')
        setStorage('l', 'refreshUntil', cookie.expires_at, 365)
      }
    },

    async updateProfile(payload) {
      const id = this.data?.id
      if (!id) return

      const rsp = await HTTPAuth.patch(
        url({ type: 'u', url: `django_resaas/users/${id}/`, params: {} }),
        payload
      )

      this.data = { ...this.data, ...rsp.data }
      setStorage('l', 'user', JSON.stringify(this.data), 365)

      return rsp
    },

    async change_password_email(email, antiga, nova) {
      const data = { email: email, password: antiga, passwordNova: nova }
      const rsp = await HTTPAuth.post(url({type: "u", url: "password/change/email/", params: {}}), data )
      return rsp
    },

    async change_password_numero(mobile, otp, nova) {
      const data = { mobile: mobile, otp: otp, password: nova }
      const rsp = await HTTPAuth.post(url({type: "u", url: "password/change/mobile/", params: {}}), data )
      return rsp
    },

    loadFromStorage () {

      this.ResaasContext = getResaasContext()
      this.Theme = JSONSafeParse(getStorage('l', 'entityTheme'))
      this.LayoutSettings = JSONSafeParse(getStorage('l', 'entityLayoutsettings'))
      this.Typography = JSONSafeParse(getStorage('l', 'entityTypography'))
      this.AnimationSettings = JSONSafeParse(getStorage('l', 'entityAnimationSettings'))
      this.Entity = JSONSafeParse(getStorage('l', 'userEntity'))
      this.Branchs = JSONSafeParse(getStorage('l', 'userBranchs'))
      this.Entitys = JSONSafeParse(getStorage('l', 'userEntitys'))
      this.Branch = JSONSafeParse(getStorage('l', 'userBranch'))
      this.Group   = JSONSafeParse(getStorage('l', 'userGroup'))
      this.Groups   = JSONSafeParse(getStorage('l', 'userGroups'))
      this.data   = JSONSafeParse(getStorage('l', 'user'))
      this.meFresh = false
      // the access token is never stored (services/sessionToken.js): one left
      // by an older version is dropped; the next request mints a new one
      this.access   = null
      deleteStorage('l', 'access')
      this.refresh   = getStorage('l', 'refresh')
      this.RightTop   = ('' + getStorage('l', 'right_top')).toLowerCase() === 'true'
      this.LeftTop   = ('' + getStorage('l', 'left_top')).toLowerCase() === 'true'
      const perms = JSONSafeParse(getStorage('l', 'userPermissions'))
      this.Permissions = new Set(perms)


    },

    async checkSession () {

      if (!this.isTokenExpired(this.access)) {

        return
      }
      if (!this.isTokenExpired(this.refresh)) {

        try {

          await this.refreshToken()
          return
        } catch (e) {
        }
      }
    },

    // x: 'N' (flag only), 'local' (device copy only), 'x' (forget the
    // Entity too) or an Entity id (keep it as the login hint).
    // options.onlyHere: with single sign-on, end this site's session only.
    async logout(x, options = {}) {
      if (x == 'N') {
        this.isLogout = true
        this.isLogin = false
        return
      }

      // persisted BaseStore state of this user (filters, searches... of every
      // Entity/Branch) goes with the session; global preferences stay
      const userId = this.data?.id

      // nothing fetched for this session is reused by the next one
      forgetShared()

      // The local cleanup runs whether or not the server answered: a failed
      // logout request must not leave the session (tokens) on the device.
      const clearLocalSession = () => {
        if (userId) clearPersistedStates({ userId })

        // the dashboard list is the previous user's (their modules and permissions);
        // the next user must not get a tab, or request one, from it
        useDashboardStore().$patch({ dashboards: [] })

        this.data = null
        this.refresh = null
        this.access = null
        cancelProactiveRefresh()
        this.Groups = []
    
        this.Branchs = []
        this.Branch = null

        clearResaasContext()

        this.ResaasContext = null

        const userEntity = getStorage('l', 'userEntity')
        
        deleteStorage('l', 'entityTheme')
        deleteStorage('l', 'entityLayoutsettings')
        deleteStorage('l', 'entityTypography')
        deleteStorage('l', 'entityAnimationSettings')

        deleteStorage('l', 'access')
        deleteStorage('l', 'refresh')
        deleteStorage('l', 'refreshUntil')
        deleteStorage('l', 'userEntitys')
        deleteStorage('l', 'userEntity')
        deleteStorage('l', 'userBranchs')
        deleteStorage('l', 'userBranch')
        deleteStorage('l', 'user')
        deleteStorage('l', 'userGroups')
        deleteStorage('l', 'userGroup')
        deleteStorage('l', 'linga')
        deleteStorage('l', 'entityApps')
        deleteStorage('l', 'entityModelos')

        deleteStorage('l', 'translation')
        deleteStorage('l', 'userPermissions')
        deleteStorage('l', 'manterlogado')
        deleteStorage('l', 'username')
        deleteStorage('l', 'password')



        // "log out of this Entity" keeps it as the login hint for the next
        // sign-in; it is only a preference - if the next user may not use it,
        // the backend refuses the context and it is discarded
        // (issueResaasContext). The profile (Group) belonged to this session
        // and never survives it.
        if (x !== 'x' && userEntity) {
          setStorage('l', 'userEntity', userEntity)
        }
        this.Group = null
        this.Permissions = new Set()

        this.isLogout = true
        this.isLogin = false
      }

      // 'local': the session is already over on the server (e.g. signed out
      // on another domain) - only the device copy goes
      if (x === 'local') {
        clearLocalSession()
        return
      }

      // with single sign-on, signing out ends every domain of this browser
      // (services/sso.js); otherwise only this session
      let request
      if (!ssoEnabled())
        request = HTTPAuth.post(url({type: "u", url: "logout/", params: {}}), {refresh: this.refresh} )
      else if (options.onlyHere)
        request = signOutHereRequest(this.refresh)
      else
        request = signOutRequest()

      const rsp = await request
        .then(clearLocalSession)
        .catch(clearLocalSession)

      return rsp
    }

  },
})
