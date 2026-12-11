import { useEffect, useState } from 'react'
import { ArrowLeft, Ticket } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  SkeletonCard,
  StatusBadge,
  useToast,
} from '../../components/ui/index.js'
import { api } from '../../lib/api.js'
import { formatDateTime, formatPrice } from '../../lib/format.js'

export function BookingDetailPage() {
  const { id } = useParams()
  const toast = useToast()

  const [reloadCount, setReloadCount] = useState(0)
  const requestKey = `${id}|${reloadCount}`

  const [fetchState, setFetchState] = useState({
    key: '',
    booking: null,
    error: '',
    notFound: false,
    nowMs: 0,
  })

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    api
      .get(`/api/bookings/${id}`, { signal: controller.signal })
      .then((data) => {
        if (!active) return
        setFetchState({
          key: requestKey,
          booking: data,
          error: '',
          notFound: false,
          nowMs: Date.now(),
        })
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return
        setFetchState({
          key: requestKey,
          booking: null,
          error: err.message || 'Unable to load booking.',
          notFound: err.status === 404,
          nowMs: Date.now(),
        })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [id, requestKey])

  const isLoading = fetchState.key !== requestKey
  const booking = fetchState.booking

  if (isLoading) {
    return (
      <section className="ed-receipt-page">
        <Link to="/bookings" className="ed-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to bookings</span>
        </Link>
        <SkeletonCard lines={5} />
      </section>
    )
  }

  if (fetchState.notFound || (!booking && !fetchState.error)) {
    return (
      <section className="ed-receipt-page">
        <Link to="/bookings" className="ed-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to bookings</span>
        </Link>
        <EmptyState
          icon={<Ticket size={20} />}
          title="Booking not found"
          description="This booking does not exist or belongs to another account."
          action={
            <Link to="/bookings" className="ed-btn ed-btn--primary ed-btn--md">
              My bookings
            </Link>
          }
        />
      </section>
    )
  }

  if (fetchState.error) {
    return (
      <section className="ed-receipt-page">
        <Link to="/bookings" className="ed-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to bookings</span>
        </Link>
        <Alert tone="danger" title="Could not load booking" role="alert">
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
      </section>
    )
  }

  const canCancel =
    booking.status === 'CONFIRMED' &&
    booking.event?.status !== 'COMPLETED' &&
    Boolean(booking.event?.startsAt) &&
    new Date(booking.event.startsAt).getTime() > fetchState.nowMs

  const handleConfirmCancel = async () => {
    setCancelling(true)
    try {
      const updated = await api.patch(`/api/bookings/${booking.id}/cancel`)
      setFetchState((prev) => ({
        ...prev,
        booking: updated,
      }))
      setConfirmOpen(false)
      toast.success('Booking cancelled and tickets restored.')
    } catch (err) {
      toast.error(err.message || 'Unable to cancel booking.')
    } finally {
      setCancelling(false)
    }
  }

  return (
    <section className="ed-receipt-page">
      <Link to="/bookings" className="ed-back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Back to bookings</span>
      </Link>

      <div className="ed-page-header">
        <div>
          <h1>Booking Receipt</h1>
          <p className="ed-page-header__desc mono">{booking.id}</p>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      <Card>
        <CardHeader>
          <div>
            <h2>{booking.event?.title || 'Event'}</h2>
            {booking.event?.status && (
              <div style={{ marginTop: '0.375rem' }}>
                <StatusBadge status={booking.event.status} />
              </div>
            )}
          </div>
          {booking.event?.id && (
            <Link
              to={`/events/${booking.event.id}`}
              className="ed-btn ed-btn--secondary ed-btn--sm"
            >
              View event
            </Link>
          )}
        </CardHeader>

        <CardBody>
          <dl className="ed-dl">
            <dt>Booking ID</dt>
            <dd className="mono">{booking.id}</dd>

            <dt>Venue</dt>
            <dd>{booking.event?.venue || '—'}</dd>

            <dt>Event start</dt>
            <dd className="tabular">
              {formatDateTime(booking.event?.startsAt)}
            </dd>

            <dt>Quantity</dt>
            <dd className="tabular">
              {booking.quantity}{' '}
              {booking.quantity === 1 ? 'ticket' : 'tickets'}
            </dd>

            <dt>Total paid</dt>
            <dd className="tabular" style={{ fontWeight: 700 }}>
              {formatPrice(booking.totalPriceCents)}
            </dd>

            <dt>Booked on</dt>
            <dd className="tabular">{formatDateTime(booking.createdAt)}</dd>

            <dt>Last updated</dt>
            <dd className="tabular">{formatDateTime(booking.updatedAt)}</dd>
          </dl>
        </CardBody>

        {canCancel && (
          <CardFooter>
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
              Need to change plans? Cancelling restores tickets immediately.
            </span>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setConfirmOpen(true)}
            >
              Cancel booking
            </Button>
          </CardFooter>
        )}
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title="Cancel booking?"
        description={`Cancel ${booking.quantity} ${booking.quantity === 1 ? 'ticket' : 'tickets'} for "${booking.event?.title}"? Those tickets will return to the event pool.`}
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        tone="danger"
        loading={cancelling}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirmCancel}
      />
    </section>
  )
}
