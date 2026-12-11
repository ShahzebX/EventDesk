import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useToast } from '../components/ui/index.js'
import { api, onAuthExpired } from '../lib/api.js'
import { reconnectSocketWithAuth } from '../lib/socket.js'
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from '../lib/storage.js'
import { AuthContext } from './authContext.js'

export function AuthProvider({ children }) {
  const toast = useToast()
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const userRef = useRef(null)

  useEffect(() => {
    userRef.current = user
  }, [user])

  useEffect(() => {
    let cancelled = false

    async function bootstrapSession() {
      const hasToken = Boolean(getAccessToken() || getRefreshToken())
      if (!hasToken) {
        if (!cancelled) setIsLoading(false)
        return
      }

      try {
        const me = await api.get('/api/users/me')
        if (!cancelled) {
          setUser(me)
          reconnectSocketWithAuth()
        }
      } catch {
        clearTokens()
        if (!cancelled) {
          setUser(null)
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    bootstrapSession()

    const unsubscribe = onAuthExpired(() => {
      const wasSignedIn = Boolean(userRef.current)
      setUser(null)
      reconnectSocketWithAuth()
      if (wasSignedIn) {
        toast.warning('Your session expired. Please sign in again.')
      }
    })

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [toast])

  const login = useCallback(async ({ email, password }) => {
    const data = await api.post(
      '/api/auth/login',
      { email, password },
      { auth: false },
    )
    setTokens({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    })
    setUser(data.user)
    reconnectSocketWithAuth()
    return data.user
  }, [])

  const register = useCallback(async ({ name, email, password, role }) => {
    const data = await api.post(
      '/api/auth/register',
      { name, email, password, role },
      { auth: false },
    )
    setTokens({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    })
    setUser(data.user)
    reconnectSocketWithAuth()
    return data.user
  }, [])

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken()
    if (refreshToken) {
      try {
        await api.post('/api/auth/logout', { refreshToken }, { auth: false })
      } catch {
        // Proceed with local cleanup even if server revocation fails
      }
    }
    clearTokens()
    setUser(null)
    reconnectSocketWithAuth()
  }, [])

  const refreshUser = useCallback(async () => {
    const me = await api.get('/api/users/me')
    setUser(me)
    return me
  }, [])

  const hasRole = useCallback(
    (...roles) => Boolean(user && roles.includes(user.role)),
    [user],
  )

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'ADMIN',
      isOrganizer: user?.role === 'ORGANIZER' || user?.role === 'ADMIN',
      hasRole,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, isLoading, hasRole, login, register, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
