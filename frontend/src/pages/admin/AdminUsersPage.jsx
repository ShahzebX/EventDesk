import { useEffect, useState } from 'react'
import { ClipboardList, Trash2, Users } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  Pagination,
  SkeletonCard,
  StatusBadge,
  useToast,
} from '../../components/ui/index.js'
import { useAuth } from '../../context/authContext.js'
import { api } from '../../lib/api.js'
import { formatDateTime } from '../../lib/format.js'
import { AdminNav } from './AdminNav.jsx'

const PAGE_LIMIT = 20
const ROLES = ['ATTENDEE', 'ORGANIZER', 'ADMIN']

export function AdminUsersPage() {
  const { user: currentUser } = useAuth()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawPage = Number(searchParams.get('page'))
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1

  const [reloadCount, setReloadCount] = useState(0)
  const requestKey = `${page}|${reloadCount}`

  const [fetchState, setFetchState] = useState({
    key: '',
    users: [],
    pagination: { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 },
    error: '',
  })

  const [busyUserId, setBusyUserId] = useState(null)
  const [dialogState, setDialogState] = useState(null) // { type: 'deactivate' | 'delete', target }
  const [dialogLoading, setDialogLoading] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    api
      .get('/api/users', {
        signal: controller.signal,
        query: { page, limit: PAGE_LIMIT },
      })
      .then((res) => {
        if (!active) return
        setFetchState({
          key: requestKey,
          users: res?.data || [],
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
          error: err.message || 'Unable to load users.',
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

  const handleRoleChange = async (target, nextRole) => {
    if (nextRole === target.role) return
    setBusyUserId(target.id)
    try {
      const updated = await api.patch(`/api/users/${target.id}/role`, {
        role: nextRole,
      })
      setFetchState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === updated.id ? updated : u)),
      }))
      toast.success(`Updated ${target.name}'s role to ${nextRole}.`)
    } catch (err) {
      toast.error(err.message || 'Unable to change user role.')
    } finally {
      setBusyUserId(null)
    }
  }

  const handleActivate = async (target) => {
    setBusyUserId(target.id)
    try {
      const updated = await api.patch(`/api/users/${target.id}/status`, {
        isActive: true,
      })
      setFetchState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === updated.id ? updated : u)),
      }))
      toast.success(`${target.name} has been activated.`)
    } catch (err) {
      toast.error(err.message || 'Unable to activate user.')
    } finally {
      setBusyUserId(null)
    }
  }

  const handleConfirmDialog = async () => {
    if (!dialogState) return
    const { type, target } = dialogState
    setDialogLoading(true)

    try {
      if (type === 'deactivate') {
        const updated = await api.patch(`/api/users/${target.id}/status`, {
          isActive: false,
        })
        setFetchState((prev) => ({
          ...prev,
          users: prev.users.map((u) => (u.id === updated.id ? updated : u)),
        }))
        toast.success(`${target.name} deactivated and sessions revoked.`)
      } else if (type === 'delete') {
        await api.delete(`/api/users/${target.id}`)
        toast.success(`${target.name} deleted.`)
        setReloadCount((c) => c + 1)
      }
      setDialogState(null)
    } catch (err) {
      toast.error(err.message || 'Unable to complete action.')
    } finally {
      setDialogLoading(false)
    }
  }

  return (
    <section>
      <div className="ed-page-header">
        <div>
          <h1>Admin Console</h1>
          <p className="ed-page-header__desc">
            Manage user roles, account activation, and inspect system audit activity.
          </p>
        </div>
      </div>

      <AdminNav />

      {isLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      ) : fetchState.error ? (
        <Alert tone="danger" title="Could not load users" role="alert">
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
      ) : fetchState.users.length === 0 ? (
        <EmptyState
          icon={<Users size={20} />}
          title="No active users found"
          description="User accounts appear here once registered."
        />
      ) : (
        <>
          <div className="ed-table-wrap">
            <table className="ed-table">
              <thead>
                <tr>
                  <th scope="col">User</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Joined</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {fetchState.users.map((row) => {
                  const isSelf = currentUser?.id === row.id
                  const rowBusy = busyUserId === row.id

                  return (
                    <tr key={row.id}>
                      <td>
                        <div className="ed-user-cell">
                          <span className="ed-user-cell__name">
                            <span>{row.name}</span>
                            {isSelf && <Badge tone="accent">You</Badge>}
                          </span>
                          <span className="ed-user-cell__email">
                            {row.email}
                          </span>
                        </div>
                      </td>

                      <td>
                        <select
                          className="ed-inline-select"
                          aria-label={`Role for ${row.name}`}
                          value={row.role}
                          disabled={isSelf || rowBusy}
                          onChange={(e) =>
                            handleRoleChange(row, e.target.value)
                          }
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td>
                        <StatusBadge
                          status={row.isActive ? 'ACTIVE' : 'INACTIVE'}
                        />
                      </td>

                      <td className="tabular">
                        {formatDateTime(row.createdAt)}
                      </td>

                      <td>
                        <div className="ed-table-actions">
                          <Link
                            to={`/admin/audit-logs?actorId=${encodeURIComponent(row.id)}`}
                            className="ed-btn ed-btn--ghost ed-btn--sm"
                          >
                            <ClipboardList size={14} aria-hidden="true" />
                            <span>Logs</span>
                          </Link>

                          {row.isActive ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={isSelf || rowBusy}
                              onClick={() =>
                                setDialogState({
                                  type: 'deactivate',
                                  target: row,
                                })
                              }
                            >
                              Deactivate
                            </Button>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={isSelf || rowBusy}
                              loading={rowBusy}
                              onClick={() => handleActivate(row)}
                            >
                              Activate
                            </Button>
                          )}

                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isSelf || rowBusy}
                            aria-label={`Delete ${row.name}`}
                            onClick={() =>
                              setDialogState({ type: 'delete', target: row })
                            }
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            <span>Delete</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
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
            onPageChange={handlePageChange}
          />
        </>
      )}

      <ConfirmDialog
        open={Boolean(dialogState)}
        title={
          dialogState?.type === 'deactivate'
            ? 'Deactivate user?'
            : 'Delete user?'
        }
        description={
          dialogState?.type === 'deactivate'
            ? `Deactivate ${dialogState.target.name} (${dialogState.target.email})? Active refresh tokens will be revoked immediately.`
            : dialogState
              ? `Soft-delete ${dialogState.target.name} (${dialogState.target.email})? Their account will be deactivated and all sessions revoked.`
              : ''
        }
        confirmLabel={
          dialogState?.type === 'deactivate' ? 'Deactivate' : 'Delete user'
        }
        tone="danger"
        loading={dialogLoading}
        onCancel={() => setDialogState(null)}
        onConfirm={handleConfirmDialog}
      />
    </section>
  )
}
