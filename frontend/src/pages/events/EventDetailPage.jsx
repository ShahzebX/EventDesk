import { useCallback, useEffect, useState } from 'react'
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Minus,
  Pencil,
  Plus,
  Ticket,
  User,
} from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  SkeletonCard,
  StatusBadge,
  useToast,
} from '../../components/ui/index.js'
import { useAuth } from '../../context/authContext.js'
import { api } from '../../lib/api.js'
import { formatDateRange, formatPrice } from '../../lib/format.js'
import { joinEventRoom, onTicketsUpdated } from '../../lib/socket.js'

const MAX_PER_BOOKING = 10

export function EventDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const { user, isAuthenticated, isAdmin } = useAuth()
  const toast = useToast()

  const [reloadCount, setReloadCount] = useState(0)
  const requestKey = `${id}|${reloadCount}`

  const [fetchState, setFetchState] = useState({
    key: '',
    event: null,
    error: '',
    notFound: false,
    nowMs: 0,
  })

  const [quantity, setQuantity] = useState(1)
  const [bookingSubmitting, setBookingSubmitting] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const [latestBooking, setLatestBooking] = useState(null)

  const refreshEvent = useCallback(() => {
    setReloadCount((c) => c + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    api
      .get(`/api/events/${id}`, { signal: controller.signal })
      .then((eventData) => {
        if (!active) return
        setFetchState({
          key: requestKey,
          event: eventData,
          error: '',
          notFound: false,
          nowMs: Date.now(),
        })
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return
        setFetchState({
          key: requestKey,
          event: null,
          error: err.message || 'Unable to load event.',
          notFound: err.status === 404,
          nowMs: Date.now(),
        })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [id, requestKey])

  useEffect(() => {
    if (!id) return undefined

    const leaveRoom = joinEventRoom(id)
    const unsubscribe = onTicketsUpdated((payload) => {
      if (!payload || payload.eventId !== id) return

      setFetchState((prev) => {
        if (!prev.event || prev.event.id !== id) return prev
        return {
          ...prev,
          event: {
            ...prev.event,
            availableTickets: payload.availableTickets,
          },
        }
      })

      setQuantity((prevQty) => {
        const cap = Math.max(1, Math.min(MAX_PER_BOOKING, payload.availableTickets))
        return Math.min(prevQty, cap)
      })
    })

    return () => {
      leaveRoom()
      unsubscribe()
    }
  }, [id])

  const isLoading = fetchState.key !== requestKey
  const event = fetchState.event

  if (isLoading) {
    return (
      <section>
        <Link to="/events" className="ed-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to events</span>
        </Link>
        <div className="ed-event-detail">
          <SkeletonCard lines={5} />
          <SkeletonCard lines={4} />
        </div>
      </section>
    )
  }

  if (fetchState.notFound || (!event && !fetchState.error)) {
    return (
      <section>
        <Link to="/events" className="ed-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to events</span>
        </Link>
        <EmptyState
          icon={<Ticket size={20} />}
          title="Event not found"
          description="This event may have been removed or is not yet published."
          action={
            <Link to="/events" className="ed-btn ed-btn--primary ed-btn--md">
              Browse events
            </Link>
          }
        />
      </section>
    )
  }

  if (fetchState.error) {
    return (
      <section>
        <Link to="/events" className="ed-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to events</span>
        </Link>
        <Alert tone="danger" title="Could not load event" role="alert">
          <p>{fetchState.error}</p>
          <div style={{ marginTop: '0.75rem' }}>
            <Button size="sm" variant="secondary" onClick={refreshEvent}>
              Retry
            </Button>
          </div>
        </Alert>
      </section>
    )
  }

  const maxQuantity = Math.min(
    MAX_PER_BOOKING,
    Math.max(0, event.availableTickets),
  )
  const safeQuantity = Math.max(1, Math.min(quantity, Math.max(1, maxQuantity)))
  const eventStarted = new Date(event.startsAt).getTime() <= fetchState.nowMs
  const canEdit = Boolean(
    user && (isAdmin || user.id === event.organizerId),
  )
  const canBook =
    event.status === 'PUBLISHED' &&
    !eventStarted &&
    event.availableTickets > 0

  const handleBook = async (e) => {
    e.preventDefault()
    setBookingError('')
    setLatestBooking(null)
    setBookingSubmitting(true)

    try {
      const booking = await api.post('/api/bookings', {
        eventId: event.id,
        quantity: safeQuantity,
      })

      setLatestBooking(booking)
      setQuantity(1)
      setFetchState((prev) =>
        prev.event
          ? {
              ...prev,
              event: {
                ...prev.event,
                availableTickets: Math.max(
                  0,
                  prev.event.availableTickets - safeQuantity,
                ),
              },
            }
          : prev,
      )
      toast.success(
        `Booked ${safeQuantity} ${safeQuantity === 1 ? 'ticket' : 'tickets'}.`,
      )
    } catch (err) {
      setBookingError(err.message || 'Unable to complete booking.')
      refreshEvent()
    } finally {
      setBookingSubmitting(false)
    }
  }

  return (
    <section>
      <Link to="/events" className="ed-back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Back to events</span>
      </Link>

      <div className="ed-event-detail">
        <div className="ed-event-detail__main">
          <div>
            <div className="ed-event-detail__badges">
              <StatusBadge status={event.status} />
              <Badge tone="neutral">{event.category}</Badge>
            </div>

            <div className="ed-event-detail__title-row">
              <h1>{event.title}</h1>
              {canEdit && (
                <Link
                  to={
                    event.status === 'DRAFT' || event.status === 'PUBLISHED'
                      ? `/organizer/events/${event.id}/edit`
                      : '/organizer/events'
                  }
                  className="ed-btn ed-btn--secondary ed-btn--sm"
                >
                  <Pencil size={14} aria-hidden="true" />
                  <span>Manage in Studio</span>
                </Link>
              )}
            </div>

            {event.organizer?.name && (
              <p className="ed-event-detail__host">
                <User
                  size={14}
                  aria-hidden="true"
                  style={{ verticalAlign: '-2px', marginRight: '0.375rem' }}
                />
                Hosted by <strong>{event.organizer.name}</strong>
              </p>
            )}
          </div>

          <div className="ed-facts-grid">
            <div className="ed-fact">
              <div className="ed-fact__icon" aria-hidden="true">
                <Calendar size={16} />
              </div>
              <div>
                <div className="ed-fact__label">Date &amp; time</div>
                <div className="ed-fact__value tabular">
                  {formatDateRange(event.startsAt, event.endsAt)}
                </div>
              </div>
            </div>

            <div className="ed-fact">
              <div className="ed-fact__icon" aria-hidden="true">
                <MapPin size={16} />
              </div>
              <div>
                <div className="ed-fact__label">Venue</div>
                <div className="ed-fact__value">{event.venue}</div>
              </div>
            </div>

            <div className="ed-fact">
              <div className="ed-fact__icon" aria-hidden="true">
                <Ticket size={16} />
              </div>
              <div>
                <div className="ed-fact__label">Tickets remaining</div>
                <div className="ed-fact__value tabular">
                  {event.availableTickets} / {event.totalTickets}
                </div>
              </div>
            </div>
          </div>

          <Card>
            <CardHeader>
              <h2>About this event</h2>
            </CardHeader>
            <CardBody>
              <p className="ed-event-desc">{event.description}</p>

              {Array.isArray(event.tags) && event.tags.length > 0 && (
                <div className="ed-tag-list" style={{ marginTop: '1.25rem' }}>
                  {event.tags.map((t) => (
                    <Link
                      key={t}
                      to={`/events?tag=${encodeURIComponent(t)}`}
                      className="ed-tag"
                    >
                      #{t}
                    </Link>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2>Attendee reviews</h2>
            </CardHeader>
            <CardBody>
              <p style={{ color: 'var(--ink-secondary)' }}>
                Verified attendee reviews and organizer replies will appear here in Phase 5.
              </p>
            </CardBody>
          </Card>
        </div>

        <aside className="ed-booking-panel" aria-label="Ticket booking">
          <Card>
            <CardHeader>
              <div>
                <div className="ed-booking-panel__price tabular">
                  {formatPrice(event.ticketPriceCents)}
                  {event.ticketPriceCents > 0 && (
                    <span className="ed-booking-panel__unit"> / ticket</span>
                  )}
                </div>
                <div
                  className="tabular"
                  style={{
                    fontSize: 'var(--text-xs)',
                    color: 'var(--ink-secondary)',
                    marginTop: '0.25rem',
                  }}
                >
                  {event.availableTickets} available
                </div>
              </div>
              <span className="ed-live-indicator">
                <span className="ed-live-dot" aria-hidden="true" />
                Live
              </span>
            </CardHeader>

            <CardBody>
              {bookingError && (
                <Alert
                  tone="danger"
                  role="alert"
                  style={{ marginBottom: '1rem' }}
                >
                  {bookingError}
                </Alert>
              )}

              {event.status !== 'PUBLISHED' ? (
                <Alert tone="info">
                  Tickets can only be booked while an event is published.
                </Alert>
              ) : eventStarted ? (
                <Alert tone="info">
                  This event has already started, so booking is closed.
                </Alert>
              ) : event.availableTickets <= 0 ? (
                <Alert tone="danger">
                  Sold out. Stay on this page for live updates if booked tickets are cancelled.
                </Alert>
              ) : !isAuthenticated ? (
                <div>
                  <p style={{ color: 'var(--ink-secondary)' }}>
                    Sign in to reserve up to {maxQuantity}{' '}
                    {maxQuantity === 1 ? 'ticket' : 'tickets'} with instant confirmation.
                  </p>
                  <div className="ed-auth-prompt-actions">
                    <Link
                      to="/login"
                      state={{ from: location }}
                      className="ed-btn ed-btn--primary ed-btn--md ed-btn--full"
                    >
                      Sign in to book
                    </Link>
                    <Link
                      to="/register"
                      className="ed-btn ed-btn--secondary ed-btn--md ed-btn--full"
                    >
                      Create account
                    </Link>
                  </div>
                </div>
              ) : (
                <form className="ed-booking-form" onSubmit={handleBook}>
                  <div className="ed-field">
                    <label htmlFor="booking-qty" className="ed-field__label">
                      Quantity (max {maxQuantity})
                    </label>
                    <div className="ed-qty-row">
                      <button
                        type="button"
                        className="ed-qty-btn"
                        aria-label="Decrease ticket quantity"
                        disabled={safeQuantity <= 1 || bookingSubmitting}
                        onClick={() =>
                          setQuantity(Math.max(1, safeQuantity - 1))
                        }
                      >
                        <Minus size={15} aria-hidden="true" />
                      </button>

                      <input
                        id="booking-qty"
                        type="number"
                        min={1}
                        max={maxQuantity}
                        className="ed-control ed-qty-input tabular"
                        value={safeQuantity}
                        disabled={bookingSubmitting}
                        onChange={(e) => {
                          const val = Number(e.target.value)
                          if (!Number.isNaN(val)) {
                            setQuantity(
                              Math.max(1, Math.min(maxQuantity, Math.trunc(val))),
                            )
                          }
                        }}
                      />

                      <button
                        type="button"
                        className="ed-qty-btn"
                        aria-label="Increase ticket quantity"
                        disabled={safeQuantity >= maxQuantity || bookingSubmitting}
                        onClick={() =>
                          setQuantity(Math.min(maxQuantity, safeQuantity + 1))
                        }
                      >
                        <Plus size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="ed-summary-row">
                    <span>Total</span>
                    <span className="ed-summary-row__total tabular">
                      {formatPrice(safeQuantity * event.ticketPriceCents)}
                    </span>
                  </div>

                  <Button
                    type="submit"
                    fullWidth
                    loading={bookingSubmitting}
                    disabled={!canBook}
                    leftIcon={<Ticket size={16} aria-hidden="true" />}
                  >
                    Book {safeQuantity}{' '}
                    {safeQuantity === 1 ? 'ticket' : 'tickets'}
                  </Button>
                </form>
              )}

              {latestBooking && (
                <div className="ed-booking-receipt" role="status">
                  <div className="ed-booking-receipt__title">
                    Booking confirmed
                  </div>
                  <div className="ed-booking-receipt__id mono">
                    ID: {latestBooking.id}
                  </div>
                  <div className="ed-booking-receipt__links">
                    <Link to={`/bookings/${latestBooking.id}`}>
                      View receipt
                    </Link>
                    <Link to="/bookings">My bookings</Link>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </aside>
      </div>
    </section>
  )
}
