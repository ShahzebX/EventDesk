import { useCallback, useEffect, useMemo, useState } from 'react'
import { useToast } from '../components/ui/index.js'
import { api } from '../lib/api.js'
import { onNotificationNew } from '../lib/socket.js'
import { useAuth } from './authContext.js'
import { NotificationContext } from './notificationContext.js'

export function NotificationProvider({ children }) {
  const { isAuthenticated, user } = useAuth()
  const toast = useToast()
  const [unreadCount, setUnreadCount] = useState(0)
  const [latestNotification, setLatestNotification] = useState(null)

  const refreshUnreadCount = useCallback(async () => {
    if (!isAuthenticated) return 0

    try {
      const res = await api.get('/api/notifications', {
        query: { limit: 1 },
      })
      const nextCount = typeof res?.unreadCount === 'number' ? res.unreadCount : 0
      setUnreadCount(nextCount)
      return nextCount
    } catch {
      return null
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated || !user?.id) return undefined

    let cancelled = false

    api
      .get('/api/notifications', { query: { limit: 1 } })
      .then((res) => {
        if (!cancelled) {
          setUnreadCount(
            typeof res?.unreadCount === 'number' ? res.unreadCount : 0,
          )
        }
      })
      .catch(() => {
        // Ignore silent fetch failures (e.g. backend offline)
      })

    const unsubscribe = onNotificationNew((notification) => {
      if (!notification) return
      setLatestNotification(notification)
      setUnreadCount((prev) => prev + 1)
      toast.info(notification.message || 'You have a new notification.', {
        title: notification.title || 'Notification',
      })
    })

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [isAuthenticated, user?.id, toast])

  const value = useMemo(
    () => ({
      unreadCount: isAuthenticated ? unreadCount : 0,
      setUnreadCount,
      refreshUnreadCount,
      latestNotification: isAuthenticated ? latestNotification : null,
    }),
    [isAuthenticated, unreadCount, refreshUnreadCount, latestNotification],
  )

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  )
}
