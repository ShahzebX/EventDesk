import { useEffect, useState } from 'react'
import {
  Ban,
  Calendar,
  MapPin,
  Pencil,
  Plus,
  Send,
  Trash2,
  Wrench,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Pagination,
  SkeletonCard,
  StatusBadge,
  useToast,
} from '../../components/ui/index.js'
import { api } from '../../lib/api.js'
import { formatDateRange, formatPrice } from '../../lib/format.js'

const PAGE_LIMIT = 12

export function OrganizerEventsPage() {
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawPage = Number(searchParams.get('page'))
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1

  const [reloadCount, setReloadCount] = useState(0)
  const requestKey = `${page}|${reloadCount}`

  const [fetchState, setFetchState] = useState({
    key: '',
    events: [],
    pagination: { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 },
    error: '',
    nowMs: 0,
  })

  const [dialogState, setDialogState] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    api
      .get('/api/events/mine', {
        signal: controller.signal,
        query: { page, limit: PAGE_LIMIT },
      })
      .then((res) => {
        if (!active) return
        setFetchState({
          key: requestKey,
          events: res?.data || [],
          pagination: res?.pagination || {
            page,
            limit: PAGE_LIMIT,
            total: 0,
            totalPages: 1,
          },
          error: '',
          nowMs: Date.now(),
        })
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return
        setFetchState((prev) => ({
          ...prev,
          key: requestKey,
          error: err.message || 'Unable to load your events.',
          nowMs: Date.now(),
        }))
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [requestKey, page])

  const isLoading = fetchState.key !== requestKey

  const handlePageChange = (nextPage) => {
    const next = new URLSearchParams(searchParams)
    if (nextPage > 1) {
      next.set('page', String(nextPage))
    } else {
      next.delete('page')
    }
    setSearchParams(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleConfirmAction = async () => {
    if (!dialogState) return
    const { type, event } = dialogState
    setActionLoading(true)

    try {
      if (type === 'publish') {
        const updated = await api.patch(`/api/events/${event.id}/publish`)
        setFetchState((prev) => ({
          ...prev,
          events: prev.events.map((item) =>
            item.id === updated.id ? { ...item, ...updated } : item,
          ),
        }))
        toast.success(`"${event.title}" is now published.`)
      } else if (type === 'cancel') {
        const updated = await api.patch(`/api/events/${event.id}/cancel`)
        setFetchState((prev) => ({
          ...prev,
          events: prev.events.map((item) =>
            item.id === updated.id ? { ...item, ...updated } : item,
          ),
        }))
        toast.success(`"${event.title}" has been cancelled.`)
      } else if (type === 'delete') {
        await api.delete(`/api/events/${event.id}`)
        toast.success(`"${event.title}" deleted.`)
        setReloadCount((c) => c + 1)
      }
      setDialogState(null)
    } catch (err) {
      toast.error(err.message || 'Unable to complete action.')
    } finally {
      setActionLoading(false)
    }
  }

  const dialogConfig = (() => {
    if (!dialogState) return null
    const { type, event } = dialogState
    if (type === 'publish') {
      return {
        title: 'Publish event?',
        description: `Publish "${event.title}" so attendees can discover it and book tickets immediately.`,
        confirmLabel: 'Publish event',
        tone: 'primary',
      }
    }
    if (type === 'cancel') {
      return {
        title: 'Cancel event?',
        description: `Cancel "${event.title}"? ${
          event.status === 'PUBLISHED'
            ? 'All confirmed attendees will be notified and ticket sales will stop.'
            : 'This draft event will be marked as cancelled.'
        } This action cannot be undone.`,
        confirmLabel: 'Cancel event',
        tone: 'danger',
      }
    }
    return {
      title: 'Delete event?',
      description: `Remove "${event.title}" from your studio? This soft-deletes the event record.`,
      confirmLabel: 'Delete event',
      tone: 'danger',
    }
  })()

  return (
    <section>
      <div className="ed-page-header">
        <div>
          <h1>Organizer Studio</h1>
          <p className="ed-page-header__desc">
            Create draft events, manage capacity, and control publishing status.
          </p>
        </div>

        <Link
          to="/organizer/events/new"
          className="ed-btn ed-btn--primary ed-btn--md"
        >
          <Plus size={16} aria-hidden="true" />
          <span>New event</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="ed-studio-list" aria-label="Loading your events">
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonCard key={idx} lines={2} />
          ))}
        </div>
      ) : fetchState.error ? (
        <Alert tone="danger" title="Could not load your events" role="alert">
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
      ) : fetchState.events.length === 0 ? (
        <EmptyState
          icon={<Wrench size={20} />}
          title="No events created yet"
          description="Create your first draft event to configure ticket pricing, capacity, and schedule."
          action={
            <Link
              to="/organizer/events/new"
              className="ed-btn ed-btn--primary ed-btn--md"
            >
              Create your first event
            </Link>
          }
        />
      ) : (
        <>
          <div className="ed-studio-list">
            {fetchState.events.map((event) => {
              const sold = Math.max(
                0,
                (event.totalTickets || 0) - (event.availableTickets || 0),
              )
              const editable =
                event.status === 'DRAFT' || event.status === 'PUBLISHED'
              const canPublish =
                event.status === 'DRAFT' &&
                new Date(event.startsAt).getTime() > fetchState.nowMs

              return (
                <Card key={event.id}>
                  <div className="ed-studio-card__body">
                    <div className="ed-studio-card__main">
                      <div className="ed-studio-card__title-row">
                        <Link
                          to={`/events/${event.id}`}
                          className="ed-studio-card__title"
                        >
                          {event.title}
                        </Link>
                        <StatusBadge status={event.status} />
                        <Badge tone="neutral">{event.category}</Badge>
                      </div>

                      <div className="ed-studio-card__meta">
                        <span className="ed-meta-row">
                          <Calendar size={14} aria-hidden="true" />
                          <span className="tabular">
                            {formatDateRange(event.startsAt, event.endsAt)}
                          </span>
                        </span>
                        <span className="ed-meta-row">
                          <MapPin size={14} aria-hidden="true" />
                          <span>{event.venue}</span>
                        </span>
                      </div>
                    </div>

                    <div className="ed-studio-card__right">
                      <div className="ed-studio-card__stats">
                        <span className="ed-studio-card__price tabular">
                          {formatPrice(event.ticketPriceCents)}
                        </span>
                        <span className="ed-studio-card__capacity tabular">
                          {sold} / {event.totalTickets} booked ({event.availableTickets} left)
                        </span>
                      </div>

                      <div className="ed-studio-card__actions">
                        {editable && (
                          <Link
                            to={`/organizer/events/${event.id}/edit`}
                            className="ed-btn ed-btn--secondary ed-btn--sm"
                          >
                            <Pencil size={14} aria-hidden="true" />
                            <span>Edit</span>
                          </Link>
                        )}

                        {canPublish && (
                          <Button
                            variant="primary"
                            size="sm"
                            leftIcon={<Send size={14} aria-hidden="true" />}
                            onClick={() =>
                              setDialogState({ type: 'publish', event })
                            }
                          >
                            Publish
                          </Button>
                        )}

                        {editable && (
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<Ban size={14} aria-hidden="true" />}
                            onClick={() =>
                              setDialogState({ type: 'cancel', event })
                            }
                          >
                            Cancel
                          </Button>
                        )}

                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${event.title}`}
                          onClick={() =>
                            setDialogState({ type: 'delete', event })
                          }
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          <span>Delete</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>

          <Pagination
            page={fetchState.pagination.page}
            totalPages={fetchState.pagination.totalPages}
            total={fetchState.pagination.total}
            limit={fetchState.pagination.limit}
            onPageChange={handlePageChange}
          />
        </>
      )}

      <ConfirmDialog
        open={Boolean(dialogConfig)}
        title={dialogConfig?.title || ''}
        description={dialogConfig?.description || ''}
        confirmLabel={dialogConfig?.confirmLabel || 'Confirm'}
        tone={dialogConfig?.tone || 'primary'}
        loading={actionLoading}
        onCancel={() => setDialogState(null)}
        onConfirm={handleConfirmAction}
      />
    </section>
  )
}
