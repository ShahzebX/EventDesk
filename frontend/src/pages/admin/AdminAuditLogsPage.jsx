import { Fragment, useEffect, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  ClipboardList,
  RotateCcw,
  Search,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Input,
  Pagination,
  SkeletonCard,
  StatusBadge,
} from '../../components/ui/index.js'
import { api } from '../../lib/api.js'
import {
  formatDateTime,
  formatEnumLabel,
  formatRelativeTime,
} from '../../lib/format.js'
import { AdminNav } from './AdminNav.jsx'

const PAGE_LIMIT = 20

const COMMON_ACTIONS = [
  'EVENT_CREATED',
  'EVENT_CANCELLED',
  'BOOKING_CREATED',
  'BOOKING_CANCELLED',
  'USER_ROLE_CHANGED',
]

const COMMON_ENTITIES = ['Event', 'Booking', 'User']

function getActionTone(action = '') {
  if (action.endsWith('_CANCELLED')) return 'danger'
  if (action.endsWith('_CREATED')) return 'success'
  if (action.includes('ROLE')) return 'info'
  return 'neutral'
}

export function AdminAuditLogsPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const action = searchParams.get('action') || ''
  const entityType = searchParams.get('entityType') || ''
  const entityId = searchParams.get('entityId') || ''
  const actorId = searchParams.get('actorId') || ''
  const rawPage = Number(searchParams.get('page'))
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1

  const paramsKey = `${page}|${action}|${entityType}|${entityId}|${actorId}`

  const [draft, setDraft] = useState({
    key: paramsKey,
    action,
    entityType,
    entityId,
    actorId,
  })
  const [reloadCount, setReloadCount] = useState(0)
  const requestKey = `${paramsKey}|${reloadCount}`

  const [fetchState, setFetchState] = useState({
    key: '',
    logs: [],
    pagination: { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 },
    error: '',
  })

  const [expandedIds, setExpandedIds] = useState({})

  const actionInput = draft.key === paramsKey ? draft.action : action
  const entityTypeInput =
    draft.key === paramsKey ? draft.entityType : entityType
  const entityIdInput = draft.key === paramsKey ? draft.entityId : entityId
  const actorIdInput = draft.key === paramsKey ? draft.actorId : actorId

  const hasFilters = Boolean(action || entityType || entityId || actorId)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    api
      .get('/api/audit-logs', {
        signal: controller.signal,
        query: {
          page,
          limit: PAGE_LIMIT,
          action: action || undefined,
          entityType: entityType || undefined,
          entityId: entityId || undefined,
          actorId: actorId || undefined,
        },
      })
      .then((res) => {
        if (!active) return
        setFetchState({
          key: requestKey,
          logs: res?.data || [],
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
          error: err.message || 'Unable to load audit logs.',
        }))
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [requestKey, page, action, entityType, entityId, actorId])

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

  const handleFilterSubmit = (e) => {
    e.preventDefault()
    updateParams({
      action: actionInput.trim(),
      entityType: entityTypeInput.trim(),
      entityId: entityIdInput.trim(),
      actorId: actorIdInput.trim(),
    })
  }

  const handleReset = () => {
    setDraft({
      key: '',
      action: '',
      entityType: '',
      entityId: '',
      actorId: '',
    })
    setSearchParams(new URLSearchParams())
  }

  const toggleExpanded = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <section>
      <div className="ed-page-header">
        <div>
          <h1>Admin Console</h1>
          <p className="ed-page-header__desc">
            Inspect chronological audit events across users, events, and bookings.
          </p>
        </div>
      </div>

      <AdminNav />

      <form
        className="ed-filter-bar"
        onSubmit={handleFilterSubmit}
        aria-label="Filter audit logs"
      >
        <div className="ed-filter-grid">
          <Input
            label="Action"
            list="ed-audit-actions"
            placeholder="e.g. BOOKING_CREATED"
            value={actionInput}
            onChange={(e) =>
              setDraft({
                key: paramsKey,
                action: e.target.value,
                entityType: entityTypeInput,
                entityId: entityIdInput,
                actorId: actorIdInput,
              })
            }
          />
          <datalist id="ed-audit-actions">
            {COMMON_ACTIONS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>

          <Input
            label="Entity type"
            list="ed-audit-entities"
            placeholder="e.g. Event, Booking"
            value={entityTypeInput}
            onChange={(e) =>
              setDraft({
                key: paramsKey,
                action: actionInput,
                entityType: e.target.value,
                entityId: entityIdInput,
                actorId: actorIdInput,
              })
            }
          />
          <datalist id="ed-audit-entities">
            {COMMON_ENTITIES.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>

          <Input
            label="Entity ID"
            placeholder="UUID"
            value={entityIdInput}
            onChange={(e) =>
              setDraft({
                key: paramsKey,
                action: actionInput,
                entityType: entityTypeInput,
                entityId: e.target.value,
                actorId: actorIdInput,
              })
            }
          />

          <Input
            label="Actor ID"
            placeholder="Actor UUID"
            value={actorIdInput}
            onChange={(e) =>
              setDraft({
                key: paramsKey,
                action: actionInput,
                entityType: entityTypeInput,
                entityId: entityIdInput,
                actorId: e.target.value,
              })
            }
          />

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
                onClick={handleReset}
              >
                Reset
              </Button>
            )}
          </div>
        </div>
      </form>

      {isLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      ) : fetchState.error ? (
        <Alert tone="danger" title="Could not load audit logs" role="alert">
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
      ) : fetchState.logs.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={20} />}
          title={
            hasFilters
              ? 'No audit logs match these filters'
              : 'No audit logs recorded yet'
          }
          description={
            hasFilters
              ? 'Try clearing one of the filters to inspect earlier activity.'
              : 'System events such as bookings, cancellations, and role updates will appear here.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" onClick={handleReset}>
                Reset filters
              </Button>
            ) : null
          }
        />
      ) : (
        <>
          <div className="ed-table-wrap">
            <table className="ed-table">
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">Actor</th>
                  <th scope="col">Action</th>
                  <th scope="col">Entity</th>
                  <th scope="col">Metadata</th>
                </tr>
              </thead>
              <tbody>
                {fetchState.logs.map((log) => {
                  const hasMetadata =
                    log.metadata !== null && log.metadata !== undefined
                  const isExpanded = Boolean(expandedIds[log.id])

                  return (
                    <Fragment key={log.id}>
                      <tr>
                        <td className="tabular">
                          <div>{formatDateTime(log.createdAt)}</div>
                          <div
                            style={{
                              fontSize: 'var(--text-xs)',
                              color: 'var(--ink-muted)',
                            }}
                          >
                            {formatRelativeTime(log.createdAt)}
                          </div>
                        </td>

                        <td>
                          {log.actor ? (
                            <div className="ed-user-cell">
                              <span className="ed-user-cell__name">
                                <span>{log.actor.name}</span>
                                <StatusBadge status={log.actor.role} />
                              </span>
                              <span className="ed-user-cell__email">
                                {log.actor.email}
                              </span>
                              {log.actorId && (
                                <div style={{ marginTop: '0.25rem' }}>
                                  <button
                                    type="button"
                                    className="ed-id-btn"
                                    title="Filter by this actor ID"
                                    onClick={() =>
                                      updateParams({ actorId: log.actorId })
                                    }
                                  >
                                    {log.actorId.slice(0, 8)}…
                                  </button>
                                </div>
                              )}
                            </div>
                          ) : (
                            <Badge tone="neutral">System</Badge>
                          )}
                        </td>

                        <td>
                          <Badge tone={getActionTone(log.action)}>
                            {formatEnumLabel(log.action)}
                          </Badge>
                        </td>

                        <td>
                          <div className="ed-user-cell">
                            <span className="ed-user-cell__name">
                              {log.entityType}
                            </span>
                            <button
                              type="button"
                              className="ed-id-btn"
                              title={`Filter by entity ${log.entityId}`}
                              onClick={() =>
                                updateParams({ entityId: log.entityId })
                              }
                            >
                              {log.entityId}
                            </button>
                          </div>
                        </td>

                        <td>
                          {hasMetadata ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-expanded={isExpanded}
                              leftIcon={
                                isExpanded ? (
                                  <ChevronDown size={14} aria-hidden="true" />
                                ) : (
                                  <ChevronRight size={14} aria-hidden="true" />
                                )
                              }
                              onClick={() => toggleExpanded(log.id)}
                            >
                              {isExpanded ? 'Hide' : 'Inspect'}
                            </Button>
                          ) : (
                            <span style={{ color: 'var(--ink-muted)' }}>—</span>
                          )}
                        </td>
                      </tr>

                      {hasMetadata && isExpanded && (
                        <tr className="ed-meta-expand-row">
                          <td colSpan={5}>
                            <pre className="ed-json-pre mono">
                              {JSON.stringify(log.metadata, null, 2)}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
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
