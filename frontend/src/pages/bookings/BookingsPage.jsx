import { useEffect, useState } from 'react'
import { Calendar, MapPin, Ticket } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Alert,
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
import {
  formatDateTime,
  formatPrice,
  formatRelativeTime,
} from '../../lib/format.js'

const PAGE_LIMIT = 10

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export function BookingsPage() {
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawStatus = searchParams.get('status') || ''
  const status =
    rawStatus === 'CONFIRMED' || rawStatus === 'CANCELLED' ? rawStatus : ''
  const rawPage = Number(searchParams.get('page'))
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1

  const [reloadCount, setReloadCount] = useState(0)
  const requestKey = `${status}|${page}|${reloadCount}`

  const [fetchState, setFetchState] = useState({
    key: '',
    bookings: [],
    pagination: { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 },
    error: '',
    nowMs: 0,
  })

  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling, setCancelling] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    api
      .get('/api/bookings/me', {
        signal: controller.signal,
        query: {
          page,
          limit: PAGE_LIMIT,
          status: status || undefined,
        },
      })
      .then((res) => {
        if (!active) return
        setFetchState({
          key: requestKey,
          bookings: res?.data || [],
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
          error: err.message || 'Unable to load bookings.',
          nowMs: Date.now(),
        }))
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [requestKey, page, status])

  const isLoading = fetchState.key !== requestKey

  const handleStatusChange = (nextStatus) => {
    const next = new URLSearchParams()
    if (nextStatus) next.set('status', nextStatus)
    setSearchParams(next)
  }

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

  const canCancelBooking = (booking) => {
    if (booking.status !== 'CONFIRMED') return false
    if (!booking.event) return false
    if (booking.event.status === 'COMPLETED') return false
    return new Date(booking.event.startsAt).getTime() > fetchState.nowMs
  }

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return
    setCancelling(true)
    try {
      const updated = await api.patch(
        `/api/bookings/${cancelTarget.id}/cancel`,
      )
      toast.success('Booking cancelled and tickets restored.')
      setCancelTarget(null)

      if (status === 'CONFIRMED') {
        setReloadCount((c) => c + 1)
      } else {
        setFetchState((prev) => ({
          ...prev,
          bookings: prev.bookings.map((b) =>
            b.id === updated.id ? updated : b,
          ),
        }))
      }
    } catch (err) {
      toast.error(err.message || 'Unable to cancel booking.')
    } finally {
      setCancelling(false)
    }
  }

  return (
    <section>
      <div className="ed-page-header">
        <div>
          <h1>My Bookings</h1>
          <p className="ed-page-header__desc">
            Track your reserved tickets, view receipts, or cancel upcoming bookings.
          </p>
        </div>

        <Link to="/events" className="ed-btn ed-btn--secondary ed-btn--md">
          Browse events
        </Link>
      </div>

      <div className="ed-segmented" role="tablist" aria-label="Booking status">
        {STATUS_TABS.map((tab) => {
          const active = status === tab.value
          return (
            <button
              key={tab.value || 'ALL'}
              type="button"
              role="tab"
              aria-selected={active}
              className={`ed-segmented__btn ${active ? 'ed-segmented__btn--active' : ''}`.trim()}
              onClick={() => handleStatusChange(tab.value)}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {isLoading ? (
        <div className="ed-bookings-list" aria-label="Loading bookings">
          {Array.from({ length: 3 }).map((_, idx) => (
            <SkeletonCard key={idx} lines={2} />
          ))}
        </div>
      ) : fetchState.error ? (
        <Alert tone="danger" title="Could not load bookings" role="alert">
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
      ) : fetchState.bookings.length === 0 ? (
        <EmptyState
          icon={<Ticket size={20} />}
          title={
            status
              ? `No ${status.toLowerCase()} bookings`
              : 'No bookings yet'
          }
          description={
            status
              ? 'Switch status filters or browse upcoming events.'
              : 'Reserve tickets for a published event to see your bookings here.'
          }
          action={
            status ? (
              <Button
                variant="secondary"
                onClick={() => handleStatusChange('')}
              >
                Show all bookings
              </Button>
            ) : (
              <Link to="/events" className="ed-btn ed-btn--primary ed-btn--md">
                Explore events
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="ed-bookings-list">
            {fetchState.bookings.map((booking) => (
              <Card key={booking.id}>
                <div className="ed-booking-card__body">
                  <div className="ed-booking-card__info">
                    <div className="ed-booking-card__title-row">
                      <Link
                        to={`/events/${booking.event?.id}`}
                        className="ed-booking-card__title"
                      >
                        {booking.event?.title || 'Event'}
                      </Link>
                      <StatusBadge status={booking.status} />
                      {booking.event?.status &&
                        booking.event.status !== 'PUBLISHED' && (
                          <StatusBadge status={booking.event.status} />
                        )}
                    </div>

                    <div className="ed-booking-card__meta">
                      {booking.event?.startsAt && (
                        <span className="ed-meta-row">
                          <Calendar size={14} aria-hidden="true" />
                          <span className="tabular">
                            {formatDateTime(booking.event.startsAt)}
                          </span>
                        </span>
                      )}
                      {booking.event?.venue && (
                        <span className="ed-meta-row">
                          <MapPin size={14} aria-hidden="true" />
                          <span>{booking.event.venue}</span>
                        </span>
                      )}
                      <span>Booked {formatRelativeTime(booking.createdAt)}</span>
                    </div>
                  </div>

                  <div className="ed-booking-card__side">
                    <div className="ed-booking-card__totals">
                      <div className="ed-booking-card__price tabular">
                        {formatPrice(booking.totalPriceCents)}
                      </div>
                      <div className="ed-booking-card__qty tabular">
                        {booking.quantity}{' '}
                        {booking.quantity === 1 ? 'ticket' : 'tickets'}
                      </div>
                    </div>

                    <div className="ed-booking-card__actions">
                      <Link
                        to={`/bookings/${booking.id}`}
                        className="ed-btn ed-btn--secondary ed-btn--sm"
                      >
                        View receipt
                      </Link>

                      {canCancelBooking(booking) && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setCancelTarget(booking)}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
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
        open={Boolean(cancelTarget)}
        title="Cancel booking?"
        description={
          cancelTarget
            ? `Cancel ${cancelTarget.quantity} ${cancelTarget.quantity === 1 ? 'ticket' : 'tickets'} for "${cancelTarget.event?.title}"? Those tickets will immediately return to the event pool.`
            : ''
        }
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        tone="danger"
        loading={cancelling}
        onCancel={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
      />
    </section>
  )
}
