import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1'
const ACCESS_KEY = 'access_token'
const REFRESH_KEY = 'refresh_token'
const PUBLIC_AUTH_PATHS = ['/auth/login/', '/auth/signup/', '/auth/refresh/']

export const tokens = {
  access: () => localStorage.getItem(ACCESS_KEY),
  refresh: () => localStorage.getItem(REFRESH_KEY),
  set({ access, refresh }) {
    localStorage.setItem(ACCESS_KEY, access)
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

export const api = axios.create({ baseURL: API_URL, timeout: 30000 })

let sessionExpiredHandler = null
let refreshRequest = null

export function onSessionExpired(handler) {
  sessionExpiredHandler = handler
}

api.interceptors.request.use((config) => {
  const access = tokens.access()
  if (access && !PUBLIC_AUTH_PATHS.includes(config.url)) {
    config.headers.Authorization = `Bearer ${access}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    const canRefresh =
      error.response?.status === 401 &&
      original &&
      !original._retried &&
      !PUBLIC_AUTH_PATHS.includes(original.url) &&
      tokens.refresh()

    if (!canRefresh) {
      if (error.response?.status === 401 && !PUBLIC_AUTH_PATHS.includes(original?.url)) {
        tokens.clear()
        sessionExpiredHandler?.()
      }
      return Promise.reject(error)
    }

    original._retried = true
    try {
      refreshRequest ??= axios
        .post(`${API_URL}/auth/refresh/`, { refresh: tokens.refresh() }, { timeout: 15000 })
        .finally(() => {
          refreshRequest = null
        })
      const { data } = await refreshRequest
      tokens.set(data)
      original.headers.Authorization = `Bearer ${data.access}`
      return api(original)
    } catch (refreshError) {
      if (refreshError.response) {
        tokens.clear()
        sessionExpiredHandler?.()
      }
      return Promise.reject(refreshError)
    }
  },
)

export function parseApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error.response) {
    return { message: 'Cannot reach the server. Make sure Django is running.', fields: {} }
  }
  const { status, data } = error.response
  if (status === 429) {
    return { message: 'Too many attempts. Please try again later.', fields: {} }
  }
  if (data?.error) {
    return { message: data.error.message || fallback, fields: flatten(data.error.details) }
  }
  if (typeof data?.detail === 'string') {
    return { message: data.detail, fields: {} }
  }
  if (data && typeof data === 'object') {
    const fields = flatten(data)
    const general = fields.non_field_errors
    return { message: general || 'Please correct the highlighted fields.', fields }
  }
  return { message: fallback, fields: {} }
}

function flatten(details = {}) {
  return Object.fromEntries(
    Object.entries(details).map(([key, value]) => [key, Array.isArray(value) ? value.join(' ') : String(value)]),
  )
}
