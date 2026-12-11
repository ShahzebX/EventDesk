import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from './storage.js'

const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

const SKIP_REFRESH_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/refresh',
  '/api/auth/logout',
])

const authExpiredListeners = new Set()
let refreshPromise = null

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export function onAuthExpired(listener) {
  authExpiredListeners.add(listener)
  return () => {
    authExpiredListeners.delete(listener)
  }
}

function notifyAuthExpired() {
  clearTokens()
  for (const listener of authExpiredListeners) {
    try {
      listener()
    } catch {
      // Isolate listener errors
    }
  }
}

function buildUrl(path, query) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = `${BASE_URL}${normalizedPath}`
  if (!query) return url

  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value))
    }
  }
  const qs = params.toString()
  return qs ? `${url}?${qs}` : url
}

async function parseResponseBody(response) {
  if (response.status === 204) return null
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return { message: text }
  }
}

async function refreshTokensSingleFlight() {
  if (refreshPromise) return refreshPromise

  const refreshToken = getRefreshToken()
  if (!refreshToken) {
    notifyAuthExpired()
    return null
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(buildUrl('/api/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      })

      if (!response.ok) {
        notifyAuthExpired()
        return null
      }

      const data = await parseResponseBody(response)
      if (!data?.accessToken || !data?.refreshToken) {
        notifyAuthExpired()
        return null
      }

      setTokens({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      })
      return data.accessToken
    } catch {
      notifyAuthExpired()
      return null
    } finally {
      refreshPromise = null
    }
  })()

  return refreshPromise
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    query,
    body,
    headers: customHeaders = {},
    auth = true,
    signal,
    _retried = false,
  } = options

  const headers = { ...customHeaders }
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData

  if (body !== undefined && !isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }

  if (auth) {
    const token = getAccessToken()
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }

  let response
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      signal,
      body:
        body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    throw new ApiError(
      'Unable to reach the server. Check your connection and try again.',
      0,
    )
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`

  if (
    response.status === 401 &&
    auth &&
    !_retried &&
    !SKIP_REFRESH_PATHS.has(normalizedPath)
  ) {
    const nextToken = await refreshTokensSingleFlight()
    if (nextToken) {
      return apiRequest(path, { ...options, _retried: true })
    }
  }

  const data = await parseResponseBody(response)

  if (!response.ok) {
    const message =
      (data && typeof data === 'object' && data.message) ||
      `Request failed (${response.status})`
    throw new ApiError(message, response.status, data)
  }

  return data
}

export const api = {
  get: (path, options = {}) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options = {}) =>
    apiRequest(path, { ...options, method: 'POST', body }),
  patch: (path, body, options = {}) =>
    apiRequest(path, { ...options, method: 'PATCH', body }),
  delete: (path, options = {}) =>
    apiRequest(path, { ...options, method: 'DELETE' }),
}
