import { useEffect, useState } from 'react'
import { Bell, Check, MailOpen } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Pagination,
  Select,
  SkeletonCard,
  useToast,
} from '../../components/ui/index.js'
import { useNotifications } from '../../context/notificationContext.js'
import { api } from '../../lib/api.js'
import { formatEnumLabel, formatRelativeTime } from '../../lib/format.js'
import { onNotificationNew } from '../../lib/socket.js'

const PAGE_LIMIT = 15

const READ_TABS = [
  { value: '', label: 'All' },
  { value: 'false', label: 'Unread' },
  { value: 'true', label: 'Read' },
]

const NOTIFICATION_TYPES = [
  'BOOKING_CONFIRMED',
  'EVENT_CANCELLED',
  'NEW_REVIEW',
  'REVIEW_REPLY',
  'REVIEW_MENTION',
  'EVENT_REMINDER',
]

function getTypeTone(type) {
  switch (type) {
    case 'BOOKING_CONFIRMED':
      return 'success'
    case 'EVENT_CANCELLED':
      return 'danger'
    case 'EVENT_REMINDER':
      return 'warning'
    case 'NEW_REVIEW':
    case 'REVIEW_REPLY':
    case 'REVIEW_MENTION':
      return 'info'
    default:
      return 'neutral'
  }
}

export function NotificationsPage() {
  const toast = useToast()
  const { setUnreadCount } = useNotifications()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawIsRead = searchParams.get('isRead') || ''
  const isRead =
    rawIsRead === 'true' || rawIsRead === 'false' ? rawIsRead : ''
  const rawType = searchParams.get('type') || ''
  const type = NOTIFICATION_TYPES.includes(rawType) ? rawType : ''
  const rawPage = Number(searchParams.get('page'))
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1

  const [reloadCount, setReloadCount] = useState(0)
  const requestKey = `${isRead}|${type}|${page}|${reloadCount}`

  const [fetchState, setFetchState] = useState({
    key: '',
    items: [],
    pagination: { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 },
    error: '',
  })

  const [updatingId, setUpdatingId] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    api
      .get('/api/notifications', {
        signal: controller.signal,
        query: {
          page,
          limit: PAGE_LIMIT,
          type: type || undefined,
          isRead: isRead || undefined,
        },
      })
      .then((res) => {
        if (!active) return
        setFetchState({
          key: requestKey,
          items: res?.data || [],
          pagination: res?.pagination || {
            page,
            limit: PAGE_LIMIT,
            total: 0,
            totalPages: 1,
          },
          error: '',
        })
        if (typeof res?.unreadCount === 'number') {
          setUnreadCount(res.unreadCount)
        }
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return
        setFetchState((prev) => ({
          ...prev,
          key: requestKey,
          error: err.message || 'Unable to load notifications.',
        }))
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [requestKey, page, type, isRead, setUnreadCount])

  useEffect(() => {
    return onNotificationNew(() => {
      setReloadCount((c) => c + 1)
    })
  }, [])

  const isLoading = fetchState.key !== requestKey

  const updateParams = (patch, resetPage = true) => {
    const next = new URLSearchParams(searchParams)
    for (const [k, v] of Object.entries(patch)) {
      if (v) {
        next.set(k, String(v))
      } else {
        next.delete(k)
      }
    }
    if (resetPage) next.delete('page')
    setSearchParams(next)
  }

  const handleToggleRead = async (item) => {
    const nextRead = !item.isRead
    setUpdatingId(item.id)
    try {
      const updated = await api.patch(`/api/notifications/${item.id}`, {
        isRead: nextRead,
      })

      setUnreadCount((prev) =>
        Math.max(0, prev + (nextRead ? -1 : 1)),
      )

      if (isRead) {
        setReloadCount((c) => c + 1)
      } else {
        setFetchState((prev) => ({
          ...prev,
          items: prev.items.map((n) => (n.id === updated.id ? updated : n)),
        }))
      }
    } catch (err) {
      toast.error(err.message || 'Unable to update notification.')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <section>
      <div className="ed-page-header">
        <div>
          <h1>Notifications</h1>
          <p className="ed-page-header__desc">
            Real-time booking confirmations, event reminders, cancellations, and review activity.
          </p>
        </div>
      </div>

      <div className="ed-notif-toolbar">
        <div
          className="ed-segmented"
          role="tablist"
          aria-label="Notification read status"
        >
          {READ_TABS.map((tab) => {
            const active = isRead === tab.value
            return (
              <button
                key={tab.value || 'ALL'}
                type="button"
                role="tab"
                aria-selected={active}
                className={`ed-segmented__btn ${active ? 'ed-segmented__btn--active' : ''}`.trim()}
                onClick={() => updateParams({ isRead: tab.value })}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="ed-notif-type-select">
          <Select
            label="Notification type"
            value={type}
            onChange={(e) => updateParams({ type: e.target.value })}
          >
            <option value="">All types</option>
            {NOTIFICATION_TYPES.map((t) => (
              <option key={t} value={t}>
                {formatEnumLabel(t)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="ed-notif-list" aria-label="Loading notifications">
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonCard key={idx} lines={2} />
          ))}
        </div>
      ) : fetchState.error ? (
        <Alert tone="danger" title="Could not load notifications" role="alert">
          <p>{fetchState.error}</p>
          <div style={{ marginTop: '0.75rem' }}>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setReloadCount((c) => c + 1)}
            >
              Retry
            </Button>
          </div>
        </Alert>
      ) : fetchState.items.length === 0 ? (
        <EmptyState
          icon={<Bell size={20} />}
          title="No notifications match"
          description={
            isRead || type
              ? 'Try clearing your status or type filter to view other notifications.'
              : 'Bookings, reminders, and review updates will appear here automatically.'
          }
          action={
            isRead || type ? (
              <Button
                variant="secondary"
                onClick={() => setSearchParams(new URLSearchParams())}
              >
                Show all notifications
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <div className="ed-notif-list">
            {fetchState.items.map((item) => (
              <article
                key={item.id}
                className={`ed-notif-card ${item.isRead ? '' : 'ed-notif-card--unread'}`.trim()}
              >
                <div className="ed-notif-card__main">
                  <div className="ed-notif-card__meta">
                    {!item.isRead && (
                      <span
                        className="ed-notif-dot"
                        aria-label="Unread"
                        title="Unread"
                      />
                    )}
                    <Badge tone={getTypeTone(item.type)}>
                      {formatEnumLabel(item.type)}
                    </Badge>
                    <span className="ed-notif-card__time">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>

                  <div className="ed-notif-card__title">{item.title}</div>
                  <p className="ed-notif-card__message">{item.message}</p>
                </div>

                <div>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={updatingId === item.id}
                    leftIcon={
                      item.isRead ? (
                        <MailOpen size={14} aria-hidden="true" />
                      ) : (
                        <Check size={14} aria-hidden="true" />
                      )
                    }
                    onClick={() => handleToggleRead(item)}
                  >
                    {item.isRead ? 'Mark unread' : 'Mark as read'}
                  </Button>
                </div>
              </article>
            ))}
          </div>

          <Pagination
            page={fetchState.pagination.page}
            totalPages={fetchState.pagination.totalPages}
            total={fetchState.pagination.total}
            limit={fetchState.pagination.limit}
            onPageChange={(nextPage) => {
              updateParams(
                { page: nextPage > 1 ? String(nextPage) : '' },
                false,
              )
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        </>
      )}
    </section>
  )
}
