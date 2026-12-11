import { useEffect, useState } from 'react'
import { ArrowLeft, Plus, Save, X } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Input,
  SkeletonCard,
  StatusBadge,
  Textarea,
  useToast,
} from '../../components/ui/index.js'
import { api } from '../../lib/api.js'

function toDateTimeLocalValue(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function fromDateTimeLocalValue(localValue) {
  if (!localValue) return undefined
  const date = new Date(localValue)
  if (Number.isNaN(date.getTime())) return undefined
  return date.toISOString()
}

function EventFormInner({ initialEvent }) {
  const isEdit = Boolean(initialEvent)
  const toast = useToast()
  const navigate = useNavigate()

  const soldCount = initialEvent
    ? Math.max(
        0,
        (initialEvent.totalTickets || 0) - (initialEvent.availableTickets || 0),
      )
    : 0

  const [title, setTitle] = useState(initialEvent?.title || '')
  const [category, setCategory] = useState(initialEvent?.category || '')
  const [venue, setVenue] = useState(initialEvent?.venue || '')
  const [description, setDescription] = useState(
    initialEvent?.description || '',
  )
  const [startsAt, setStartsAt] = useState(
    toDateTimeLocalValue(initialEvent?.startsAt),
  )
  const [endsAt, setEndsAt] = useState(
    toDateTimeLocalValue(initialEvent?.endsAt),
  )
  const [priceDollars, setPriceDollars] = useState(
    initialEvent
      ? ((initialEvent.ticketPriceCents || 0) / 100).toFixed(2)
      : '0.00',
  )
  const [totalTickets, setTotalTickets] = useState(
    initialEvent ? String(initialEvent.totalTickets) : '50',
  )
  const [tags, setTags] = useState(
    Array.isArray(initialEvent?.tags) ? initialEvent.tags : [],
  )
  const [tagDraft, setTagDraft] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const addTag = (raw) => {
    const cleaned = raw.replace(/,/g, '').trim()
    if (!cleaned) return
    setTags((prev) => (prev.includes(cleaned) ? prev : [...prev, cleaned]))
    setTagDraft('')
  }

  const removeTag = (tagToRemove) => {
    setTags((prev) => prev.filter((item) => item !== tagToRemove))
  }

  const validate = () => {
    const errors = {}
    if (title.trim().length < 3) {
      errors.title = 'Title must be at least 3 characters.'
    }
    if (!category.trim()) {
      errors.category = 'Category is required.'
    }
    if (!venue.trim()) {
      errors.venue = 'Venue is required.'
    }
    if (!description.trim()) {
      errors.description = 'Description is required.'
    }

    const startIso = fromDateTimeLocalValue(startsAt)
    const initialStartLocal = toDateTimeLocalValue(initialEvent?.startsAt)
    const startChanged = !isEdit || startsAt !== initialStartLocal

    if (!startIso) {
      errors.startsAt = 'Start date and time are required.'
    } else if (startChanged && new Date(startIso).getTime() <= Date.now()) {
      errors.startsAt = 'Start date must be in the future.'
    }

    if (endsAt) {
      const endIso = fromDateTimeLocalValue(endsAt)
      if (!endIso) {
        errors.endsAt = 'Enter a valid end date and time.'
      } else if (startIso && new Date(endIso) <= new Date(startIso)) {
        errors.endsAt = 'End date must be after start date.'
      }
    }

    const parsedPrice = Number(priceDollars)
    if (priceDollars === '' || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      errors.priceDollars = 'Price must be 0 or greater.'
    }

    const parsedTickets = Number(totalTickets)
    const minTickets = Math.max(1, soldCount)
    if (
      !Number.isInteger(parsedTickets) ||
      parsedTickets < minTickets
    ) {
      errors.totalTickets =
        soldCount > 0
          ? `Must be a whole number of at least ${minTickets} (${soldCount} already booked).`
          : 'Must be a whole number of at least 1.'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setServerError('')

    const pendingTag = tagDraft.replace(/,/g, '').trim()
    const nextTags =
      pendingTag && !tags.includes(pendingTag) ? [...tags, pendingTag] : tags
    if (pendingTag) {
      setTags(nextTags)
      setTagDraft('')
    }

    if (!validate()) return

    const ticketPriceCents = Math.round(Number(priceDollars) * 100)
    const ticketsInt = Number(totalTickets)
    const startIso = fromDateTimeLocalValue(startsAt)
    const endIso = endsAt ? fromDateTimeLocalValue(endsAt) : undefined

    setSubmitting(true)
    try {
      if (!isEdit) {
        await api.post('/api/events', {
          title: title.trim(),
          category: category.trim(),
          venue: venue.trim(),
          description: description.trim(),
          startsAt: startIso,
          ...(endIso ? { endsAt: endIso } : {}),
          ticketPriceCents,
          totalTickets: ticketsInt,
          tags: nextTags,
        })
        toast.success('Draft event created. Publish it when ready.')
        navigate('/organizer/events')
        return
      }

      const patch = {}
      if (title.trim() !== initialEvent.title) patch.title = title.trim()
      if (category.trim() !== initialEvent.category) {
        patch.category = category.trim()
      }
      if (venue.trim() !== initialEvent.venue) patch.venue = venue.trim()
      if (description.trim() !== initialEvent.description) {
        patch.description = description.trim()
      }

      if (startsAt !== toDateTimeLocalValue(initialEvent.startsAt)) {
        patch.startsAt = startIso
      }
      if (endsAt && endsAt !== toDateTimeLocalValue(initialEvent.endsAt)) {
        patch.endsAt = endIso
      }
      if (ticketPriceCents !== initialEvent.ticketPriceCents) {
        patch.ticketPriceCents = ticketPriceCents
      }
      if (ticketsInt !== initialEvent.totalTickets) {
        patch.totalTickets = ticketsInt
      }

      const initialTags = Array.isArray(initialEvent.tags)
        ? initialEvent.tags
        : []
      if (JSON.stringify(nextTags) !== JSON.stringify(initialTags)) {
        patch.tags = nextTags
      }

      if (Object.keys(patch).length === 0) {
        toast.info('No changes to save.')
        navigate('/organizer/events')
        return
      }

      await api.patch(`/api/events/${initialEvent.id}`, patch)
      toast.success('Event updated.')
      navigate('/organizer/events')
    } catch (err) {
      setServerError(err.message || 'Unable to save event.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <h2>{isEdit ? 'Event details' : 'New draft event'}</h2>
        </div>
        {initialEvent?.status && <StatusBadge status={initialEvent.status} />}
      </CardHeader>

      <CardBody>
        <form className="ed-form-stack" onSubmit={handleSubmit} noValidate>
          {serverError && (
            <Alert tone="danger" role="alert">
              {serverError}
            </Alert>
          )}

          <Input
            label="Event title"
            placeholder="e.g. React Systems Summit 2027"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              if (fieldErrors.title) {
                setFieldErrors((prev) => ({ ...prev, title: '' }))
              }
            }}
            error={fieldErrors.title}
            required
          />

          <div className="ed-form-grid">
            <Input
              label="Category"
              placeholder="e.g. Conference, Workshop"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value)
                if (fieldErrors.category) {
                  setFieldErrors((prev) => ({ ...prev, category: '' }))
                }
              }}
              error={fieldErrors.category}
              required
            />

            <Input
              label="Venue"
              placeholder="e.g. Civic Hall, Room B"
              value={venue}
              onChange={(e) => {
                setVenue(e.target.value)
                if (fieldErrors.venue) {
                  setFieldErrors((prev) => ({ ...prev, venue: '' }))
                }
              }}
              error={fieldErrors.venue}
              required
            />
          </div>

          <Textarea
            label="Description"
            placeholder="Describe what attendees should expect, schedule highlights, and entry notes."
            value={description}
            onChange={(e) => {
              setDescription(e.target.value)
              if (fieldErrors.description) {
                setFieldErrors((prev) => ({ ...prev, description: '' }))
              }
            }}
            error={fieldErrors.description}
            required
          />

          <div className="ed-form-grid">
            <Input
              label="Starts at"
              type="datetime-local"
              value={startsAt}
              onChange={(e) => {
                setStartsAt(e.target.value)
                if (fieldErrors.startsAt) {
                  setFieldErrors((prev) => ({ ...prev, startsAt: '' }))
                }
              }}
              error={fieldErrors.startsAt}
              required
            />

            <Input
              label="Ends at"
              type="datetime-local"
              value={endsAt}
              hint="Optional"
              onChange={(e) => {
                setEndsAt(e.target.value)
                if (fieldErrors.endsAt) {
                  setFieldErrors((prev) => ({ ...prev, endsAt: '' }))
                }
              }}
              error={fieldErrors.endsAt}
            />
          </div>

          <div className="ed-form-grid">
            <Input
              label="Ticket price (USD)"
              type="number"
              min="0"
              step="0.01"
              className="tabular"
              value={priceDollars}
              hint="Enter 0.00 for a free event."
              onChange={(e) => {
                setPriceDollars(e.target.value)
                if (fieldErrors.priceDollars) {
                  setFieldErrors((prev) => ({ ...prev, priceDollars: '' }))
                }
              }}
              error={fieldErrors.priceDollars}
              required
            />

            <Input
              label="Total ticket capacity"
              type="number"
              min={Math.max(1, soldCount)}
              step="1"
              className="tabular"
              value={totalTickets}
              hint={
                isEdit && soldCount > 0
                  ? `${soldCount} already booked — capacity cannot go below ${soldCount}.`
                  : 'Total tickets available for booking.'
              }
              onChange={(e) => {
                setTotalTickets(e.target.value)
                if (fieldErrors.totalTickets) {
                  setFieldErrors((prev) => ({ ...prev, totalTickets: '' }))
                }
              }}
              error={fieldErrors.totalTickets}
              required
            />
          </div>

          <div>
            <div className="ed-tag-input-row">
              <Input
                label="Tags"
                placeholder="Type a tag and press Enter"
                value={tagDraft}
                hint="Optional keywords for catalog filtering."
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault()
                    addTag(tagDraft)
                  }
                }}
              />
              <Button
                type="button"
                variant="secondary"
                style={{ marginTop: '1.5rem' }}
                onClick={() => addTag(tagDraft)}
                leftIcon={<Plus size={15} aria-hidden="true" />}
              >
                Add
              </Button>
            </div>

            {tags.length > 0 && (
              <div className="ed-tag-chip-list">
                {tags.map((item) => (
                  <span key={item} className="ed-tag-chip">
                    <span>#{item}</span>
                    <button
                      type="button"
                      className="ed-tag-chip__remove"
                      aria-label={`Remove tag ${item}`}
                      onClick={() => removeTag(item)}
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="ed-form-actions">
            <Link
              to="/organizer/events"
              className="ed-btn ed-btn--secondary ed-btn--md"
            >
              Cancel
            </Link>
            <Button
              type="submit"
              loading={submitting}
              leftIcon={<Save size={16} aria-hidden="true" />}
            >
              {isEdit ? 'Save changes' : 'Create draft event'}
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  )
}

export function EventFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)

  const [reloadCount, setReloadCount] = useState(0)
  const requestKey = isEdit ? `${id}|${reloadCount}` : 'new'

  const [fetchState, setFetchState] = useState({
    key: isEdit ? '' : 'new',
    event: null,
    error: '',
    notFound: false,
  })

  useEffect(() => {
    if (!isEdit) return undefined
    const controller = new AbortController()
    let active = true

    api
      .get(`/api/events/${id}`, { signal: controller.signal })
      .then((data) => {
        if (!active) return
        setFetchState({
          key: requestKey,
          event: data,
          error: '',
          notFound: false,
        })
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return
        setFetchState({
          key: requestKey,
          event: null,
          error: err.message || 'Unable to load event.',
          notFound: err.status === 404,
        })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [isEdit, id, requestKey])

  const isLoading = isEdit && fetchState.key !== requestKey
  const event = fetchState.event

  return (
    <section className="ed-form-page">
      <Link to="/organizer/events" className="ed-back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Back to Organizer Studio</span>
      </Link>

      <div className="ed-page-header">
        <div>
          <h1>{isEdit ? 'Edit Event' : 'Create Event'}</h1>
          <p className="ed-page-header__desc">
            {isEdit
              ? 'Update event details, schedule, or ticket capacity.'
              : 'Events start as drafts so you can review details before publishing.'}
          </p>
        </div>
      </div>

      {isLoading ? (
        <SkeletonCard lines={6} />
      ) : isEdit && (fetchState.notFound || (!event && !fetchState.error)) ? (
        <EmptyState
          title="Event not found"
          description="This event does not exist or you do not have access to edit it."
          action={
            <Link
              to="/organizer/events"
              className="ed-btn ed-btn--primary ed-btn--md"
            >
              Back to studio
            </Link>
          }
        />
      ) : isEdit && fetchState.error ? (
        <Alert tone="danger" title="Could not load event" role="alert">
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
      ) : isEdit &&
        event &&
        event.status !== 'DRAFT' &&
        event.status !== 'PUBLISHED' ? (
        <Alert tone="info" title={`Cannot edit ${event.status.toLowerCase()} event`}>
          Only draft and published events can be edited.
        </Alert>
      ) : (
        <EventFormInner
          key={isEdit ? event?.id : 'new'}
          initialEvent={isEdit ? event : null}
        />
      )}
    </section>
  )
}
