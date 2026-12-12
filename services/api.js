


import axios from 'axios'
import { getStorage } from './storage'
import { canRefresh } from './sessionToken'
import { apiOrigin } from './apiOrigin'
import { shouldRenewContext, isContextExpiredError, contextNeedsReissue } from './contextExpiry'
import { useUserStore } from '../stores/UserStore'
import { useLoadStore } from '../stores/LoadStore'
import { Alert } from '../boot/alerts'
import { safeParse } from '../utils/json'

const apiPrefix = process.env.API_PREFIX
// the page's own origin on a site that serves the API itself (services/apiOrigin.js)
const apiBaseUrl = `${apiOrigin()}/${apiPrefix}`

let refreshPromise = null

function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = useUserStore().refreshToken()
      .finally(() => { refreshPromise = null })
  }
  return refreshPromise
}

let contextRefreshPromise = null

function refreshResaasContext() {
  if (!contextRefreshPromise) {
    contextRefreshPromise = useUserStore().refreshResaasContext()
      .finally(() => { contextRefreshPromise = null })
  }
  return contextRefreshPromise
}

export const url = (payload = { type: 'u', url: '', params: {} }) => {
  const entityType = useUserStore()?.EntityType?.name?.toLowerCase()
  let finalUrl = apiBaseUrl

  const path = String(payload.url || '').replace(/^\/+/, '')

  if (payload.type === 'nu') finalUrl += `/${entityType}`
  finalUrl += `/${path}`

  const query = new URLSearchParams({ format: 'json' })

  Object.entries(payload.params || {}).forEach(([key, value]) => {
    if (value === undefined || value === null) return

    if (Array.isArray(value)) {
      value.forEach(item => {
        if (item !== undefined && item !== null) query.append(key, item)
      })
      return
    }

    query.append(key, value)
  })

  return `${finalUrl}?${query.toString()}`
}

const createClient = (auth = false, blob = false) => {
  const instance = axios.create({
    baseURL: apiBaseUrl,
    // the HttpOnly refresh cookie of the API's own site (services/sessionToken.js)
    withCredentials: true,
    headers: { Accept: 'application/json' },
    responseType: blob ? 'blob' : 'json'
  })

  instance.interceptors.request.use(async config => {
    const User = useUserStore()
    const Load = useLoadStore()

    config.headers ||= {}

    if (
      auth &&
      !String(config.url || '').includes('resaas/context/') &&
      (
        shouldRenewContext(getStorage('s', 'resaasContextExpiresAt')) ||
        // issued for another profile/user than this tab now shows
        // (contextNeedsReissue: e.g. reload after a switch in another tab)
        (User.hasSession() && contextNeedsReissue(getStorage('s', 'resaasContextFor'), {
          user: User.data, entity: User.Entity, branch: User.Branch, group: User.Group
        }))
      )
    ) {
      try {
        await User.renewResaasContextQuietly()
      } catch {
        // handled by the reactive retry
      }
    }

    if (auth) {
      // the access token lives in memory only (services/sessionToken.js):
      // after a reload, mint one from the refresh token before the request
      if (!User.access && (canRefresh() || !User.isTokenExpired(User.refresh))) {
        try {
          await refreshAccessToken()
        } catch {
          // no new access token: the request goes without one (401 -> login)
        }
      }
      const accessToken = User.access
      const contextToken = getStorage('s', 'resaasContext')

      if (accessToken)
        config.headers.Authorization = `Bearer ${accessToken}`

      if (contextToken)
        config.headers['X-RESAAS-Context'] = contextToken
    }

    const language = safeParse(getStorage('l', 'userLang'))

    if (language?.id) config.headers.L = language.id

    if (config.data instanceof FormData)
      config.headers['Content-Type'] = 'multipart/form-data'

    config.headers.fek = process.env.FRONT_END_KEY
    config.headers.fep = process.env.FRONT_END_PASSWORD

    Load.inc()
    return config
  })

  instance.interceptors.response.use(
    response => {
      useLoadStore().dec()
      Alert(response)
      return response
    },
    async error => {
      useLoadStore().dec()

      const status = error?.response?.status
      const originalRequest = error?.config

      // a probe whose failure is an answer, not an error (UserStore
      // .resumeFromCookie: "is this browser signed in?") - no message, no logout
      if (originalRequest?.silent) return Promise.reject(error)

      if (
        auth && status === 401 && originalRequest &&
        !originalRequest._retried &&
        !String(originalRequest.url || '').includes('refresh_token/')
      ) {
        const User = useUserStore()

        // a refresh token (in memory or stored), or the HttpOnly cookie, can
        // mint a new one
        if (canRefresh() || !User.isTokenExpired(User.refresh)) {
          originalRequest._retried = true

          try {
            await refreshAccessToken()
            originalRequest.headers = {
              ...originalRequest.headers,
              Authorization: `Bearer ${User.access}`
            }
            return instance(originalRequest)
          } catch (refreshError) {
            // refresh token itself was rejected - fall through to Alert/logout below
          }
        }
      }

      if (
        auth && originalRequest &&
        !originalRequest._retriedContext &&
        await isContextExpiredError(error)
      ) {
        originalRequest._retriedContext = true

        try {
          await refreshResaasContext()

          if (useUserStore().ResaasContext) {
            return instance(originalRequest)
          }
        } catch (contextRefreshError) {
          // no Entity to rebuild the context from, or the re-issue
          // request itself failed - fall through to Alert below
        }
      }

      // a 401 on an authenticated request, or on the refresh itself (a revoked
      // or blacklisted refresh token), means the session has ended: the logout
      // below takes the user to the sign-in page, so the server's raw message
      // ("Authentication credentials were not provided.", "Token is blacklisted")
      // is not shown
      const sessionEnded = status === 401 &&
        (auth || String(originalRequest?.url || '').includes('refresh_token/'))
      if (!sessionEnded) Alert(error?.response)

      if (status === 401)
        useUserStore().logout('N')

      return Promise.reject(error)
    }
  )

  return instance
}

export const HTTPClient = createClient()
export const HTTPClientBlob = createClient(false, true)
export const HTTPAuth = createClient(true)
export const HTTPAuthBlob = createClient(true, true)

export const wsApi = apiBaseUrl .replace('https', 'wss') .replace('http', 'ws')
