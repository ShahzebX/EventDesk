import { useEffect, useState } from 'react'
import { Calendar, MapPin, Plus, RotateCcw, Search, User } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardFooter,
  EmptyState,
  Input,
  Pagination,
  Select,
  SkeletonCard,
} from '../../components/ui/index.js'
import { useAuth } from '../../context/authContext.js'
import { api } from '../../lib/api.js'
import { formatDateRange, formatPrice } from '../../lib/format.js'

const PAGE_LIMIT = 12

const SORT_OPTIONS = [
  { value: 'startsAt:asc', label: 'Date: Soonest first' },
  { value: 'startsAt:desc', label: 'Date: Latest first' },
  { value: 'ticketPriceCents:asc', label: 'Price: Low to high' },
  { value: 'ticketPriceCents:desc', label: 'Price: High to low' },
]

function parseSortValue(sortBy, order) {
  const validSort = sortBy === 'ticketPriceCents' ? 'ticketPriceCents' : 'startsAt'
  const validOrder = order === 'desc' ? 'desc' : 'asc'
  return `${validSort}:${validOrder}`
}

function getAvailabilityBadge(available, total) {
  if (available <= 0) {
    return <Badge tone="danger">Sold out</Badge>
  }
  const lowThreshold = Math.max(5, Math.ceil((total || 0) * 0.1))
  if (available <= lowThreshold) {
    return (
      <Badge tone="warning" className="tabular">
        Only {available} left
      </Badge>
    )
  }
  return (
    <span className="ed-event-card__avail tabular">
      {available} of {total} available
    </span>
  )
}

export function EventsPage() {
  const { isOrganizer } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const category = searchParams.get('category') || ''
  const tag = searchParams.get('tag') || ''
  const from = searchParams.get('from') || ''
  const to = searchParams.get('to') || ''
  const sortBy =
    searchParams.get('sortBy') === 'ticketPriceCents'
      ? 'ticketPriceCents'
      : 'startsAt'
  const order = searchParams.get('order') === 'desc' ? 'desc' : 'asc'
  const rawPage = Number(searchParams.get('page'))
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1

  const paramsKey = `${page}|${category}|${tag}|${from}|${to}|${sortBy}|${order}`

  const [draft, setDraft] = useState({ key: paramsKey, category, tag })
  const [reloadCount, setReloadCount] = useState(0)
  const requestKey = `${paramsKey}|${reloadCount}`

  const [fetchState, setFetchState] = useState({
    key: '',
    events: [],
    pagination: { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 },
    error: '',
  })

  const categoryInput = draft.key === paramsKey ? draft.category : category
  const tagInput = draft.key === paramsKey ? draft.tag : tag
  const isLoading = fetchState.key !== requestKey
  const hasFilters = Boolean(category || tag || from || to)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    api
      .get('/api/events', {
        auth: false,
        signal: controller.signal,
        query: {
          page,
          limit: PAGE_LIMIT,
          category: category || undefined,
          tag: tag || undefined,
          from: from ? `${from}T00:00:00.000Z` : undefined,
          to: to ? `${to}T23:59:59.999Z` : undefined,
          sortBy,
          order,
        },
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
        })
      })
      .catch((err) => {
        if (!active || err.name === 'AbortError') return
        setFetchState((prev) => ({
          ...prev,
          key: requestKey,
          error: err.message || 'Unable to load events.',
        }))
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [requestKey, page, category, tag, from, to, sortBy, order])

  const updateParams = (patch, resetPage = true) => {
    const next = new URLSearchParams(searchParams)
    for (const [k, v] of Object.entries(patch)) {
      if (v) {
        next.set(k, String(v))
      } else {
        next.delete(k)
      }
    }
    if (resetPage) {
      next.delete('page')
    }
    setSearchParams(next)
  }

  const handleFilterSubmit = (event) => {
    event.preventDefault()
    updateParams({
      category: categoryInput.trim(),
      tag: tagInput.trim(),
    })
  }

  const handleResetFilters = () => {
    setDraft({ key: '', category: '', tag: '' })
    setSearchParams(new URLSearchParams())
  }

  const handlePageChange = (nextPage) => {
    updateParams({ page: nextPage > 1 ? String(nextPage) : '' }, false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <section>
      <div className="ed-page-header">
        <div>
          <h1>Events</h1>
          <p className="ed-page-header__desc">
            Discover published events with real-time ticket availability.
          </p>
        </div>

        {isOrganizer && (
          <Link
            to="/organizer/events/new"
            className="ed-btn ed-btn--primary ed-btn--md"
          >
            <Plus size={16} aria-hidden="true" />
            <span>Create event</span>
          </Link>
        )}
      </div>

      <form
        className="ed-filter-bar"
        onSubmit={handleFilterSubmit}
        aria-label="Filter events"
      >
        <div className="ed-filter-grid">
          <Input
            label="Category"
            placeholder="e.g. Conference, Music"
            value={categoryInput}
            onChange={(event) =>
              setDraft({
                key: paramsKey,
                category: event.target.value,
                tag: tagInput,
              })
            }
          />

          <Input
            label="Tag"
            placeholder="e.g. react, workshop"
            value={tagInput}
            onChange={(event) =>
              setDraft({
                key: paramsKey,
                category: categoryInput,
                tag: event.target.value,
              })
            }
          />

          <Input
            label="From date"
            type="date"
            value={from}
            onChange={(event) => updateParams({ from: event.target.value })}
          />

          <Input
            label="To date"
            type="date"
            value={to}
            onChange={(event) => updateParams({ to: event.target.value })}
          />

          <Select
            label="Sort by"
            value={parseSortValue(sortBy, order)}
            onChange={(event) => {
              const [nextSort, nextOrder] = event.target.value.split(':')
              updateParams({ sortBy: nextSort, order: nextOrder })
            }}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <div className="ed-filter-actions">
            <Button
              type="submit"
              variant="secondary"
              leftIcon={<Search size={15} aria-hidden="true" />}
            >
              Apply
            </Button>
            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                leftIcon={<RotateCcw size={15} aria-hidden="true" />}
                onClick={handleResetFilters}
              >
                Reset
              </Button>
            )}
          </div>
        </div>
      </form>

      {isLoading ? (
        <div className="ed-events-grid" aria-label="Loading events">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} lines={3} />
          ))}
        </div>
      ) : fetchState.error ? (
        <Alert
          tone="danger"
          title="Could not load events"
          role="alert"
        >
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
          icon={<Calendar size={20} />}
          title={
            hasFilters ? 'No events match these filters' : 'No published events yet'
          }
          description={
            hasFilters
              ? 'Try clearing a category, tag, or date range to see more events.'
              : 'Events published by organizers will appear here.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={handleResetFilters}>
                Clear filters
              </Button>
            ) : isOrganizer ? (
              <Link
                to="/organizer/events"
                className="ed-btn ed-btn--primary ed-btn--md"
              >
                Open Organizer Studio
              </Link>
            ) : null
          }
        />
      ) : (
        <>
          <div className="ed-events-grid">
            {fetchState.events.map((item) => (
              <Card key={item.id} interactive className="ed-event-card">
                <div className="ed-event-card__body">
                  <div className="ed-event-card__top">
                    <Badge tone="neutral">{item.category}</Badge>
                  </div>

                  <Link
                    to={`/events/${item.id}`}
                    className="ed-event-card__title"
                  >
                    {item.title}
                  </Link>

                  <div className="ed-event-card__meta">
                    <div className="ed-meta-row">
                      <Calendar size={14} aria-hidden="true" />
                      <span className="tabular">
                        {formatDateRange(item.startsAt, item.endsAt)}
                      </span>
                    </div>
                    <div className="ed-meta-row">
                      <MapPin size={14} aria-hidden="true" />
                      <span>{item.venue}</span>
                    </div>
                    {item.organizer?.name && (
                      <div className="ed-meta-row">
                        <User size={14} aria-hidden="true" />
                        <span>{item.organizer.name}</span>
                      </div>
                    )}
                  </div>

                  {Array.isArray(item.tags) && item.tags.length > 0 && (
                    <div className="ed-tag-list">
                      {item.tags.slice(0, 4).map((t) => (
                        <button
                          key={t}
                          type="button"
                          className="ed-tag"
                          onClick={() => updateParams({ tag: t })}
                        >
                          #{t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <CardFooter>
                  <span className="ed-event-card__price tabular">
                    {formatPrice(item.ticketPriceCents)}
                  </span>
                  {getAvailabilityBadge(
                    item.availableTickets,
                    item.totalTickets,
                  )}
                </CardFooter>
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
    </section>
  )
}
