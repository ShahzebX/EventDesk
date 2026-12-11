import { useEffect, useState } from 'react'
import { MessageSquareReply, Pencil, Star, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  Pagination,
  Skeleton,
  StatusBadge,
  Textarea,
  useToast,
} from '../ui/index.js'
import { useAuth } from '../../context/authContext.js'
import { api } from '../../lib/api.js'
import { formatRelativeTime } from '../../lib/format.js'

const PAGE_LIMIT = 10

function StarDisplay({ rating }) {
  return (
    <span className="ed-stars" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, idx) => {
        const filled = idx < rating
        return (
          <Star
            key={idx}
            size={14}
            fill={filled ? 'currentColor' : 'none'}
            className={filled ? '' : 'ed-stars__empty'}
            aria-hidden="true"
          />
        )
      })}
    </span>
  )
}

function StarPicker({ value, onChange, disabled = false }) {
  return (
    <div className="ed-field">
      <span className="ed-field__label">Rating</span>
      <div
        className="ed-star-picker"
        role="radiogroup"
        aria-label="Event rating"
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= value
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`Rate ${star} out of 5`}
              disabled={disabled}
              className={`ed-star-btn ${active ? 'ed-star-btn--active' : ''}`.trim()}
              onClick={() => onChange(star)}
            >
              <Star
                size={16}
                fill={active ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </button>
          )
        })}
        <span
          className="tabular"
          style={{
            marginLeft: '0.5rem',
            fontSize: 'var(--text-sm)',
            color: 'var(--ink-secondary)',
          }}
        >
          {value} / 5
        </span>
      </div>
    </div>
  )
}

export function EventReviewsSection({ eventId, organizerId }) {
  const { user, isAuthenticated, isAdmin } = useAuth()
  const toast = useToast()

  const [page, setPage] = useState(1)
  const [reloadCount, setReloadCount] = useState(0)
  const requestKey = `${eventId}|${page}|${reloadCount}`

  const [fetchState, setFetchState] = useState({
    key: '',
    reviews: [],
    pagination: { page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 },
    error: '',
  })

  // Create review composer
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)

  // Reply state
  const [replyingToId, setReplyingToId] = useState(null)
  const [replyComment, setReplyComment] = useState('')
  const [replyError, setReplyError] = useState('')
  const [replying, setReplying] = useState(false)

  // Edit state (review or reply)
  const [editingItem, setEditingItem] = useState(null) // { id, isReply, rating, comment }
  const [editError, setEditError] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = useState(null) // { id, isReply }
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    api
      .get(`/api/reviews/event/${eventId}`, {
        auth: false,
        signal: controller.signal,
        query: { page, limit: PAGE_LIMIT },
      })
      .then((res) => {
        if (!active) return
        setFetchState({
          key: requestKey,
          reviews: res?.data || [],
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
          error: err.message || 'Unable to load reviews.',
        }))
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [eventId, page, requestKey])

  const isLoading = fetchState.key !== requestKey
  const reviews = fetchState.reviews
  const hasOwnReviewInList = Boolean(
    user && reviews.some((item) => item.userId === user.id),
  )
  const canReplyToEvent = Boolean(
    user && (isAdmin || user.id === organizerId),
  )

  const handleCreateReview = async (e) => {
    e.preventDefault()
    setCreateError('')
    const trimmed = comment.trim()
    if (!trimmed) {
      setCreateError('Please enter a review comment.')
      return
    }

    setCreating(true)
    try {
      await api.post('/api/reviews', {
        eventId,
        rating,
        comment: trimmed,
      })
      setComment('')
      setRating(5)
      setPage(1)
      setReloadCount((c) => c + 1)
      toast.success('Review posted.')
    } catch (err) {
      setCreateError(err.message || 'Unable to post review.')
    } finally {
      setCreating(false)
    }
  }

  const handlePostReply = async (e, reviewId) => {
    e.preventDefault()
    setReplyError('')
    const trimmed = replyComment.trim()
    if (!trimmed) {
      setReplyError('Please enter a reply.')
      return
    }

    setReplying(true)
    try {
      await api.post(`/api/reviews/${reviewId}/reply`, {
        comment: trimmed,
      })
      setReplyingToId(null)
      setReplyComment('')
      setReloadCount((c) => c + 1)
      toast.success('Reply posted.')
    } catch (err) {
      setReplyError(err.message || 'Unable to post reply.')
    } finally {
      setReplying(false)
    }
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!editingItem) return
    setEditError('')
    const trimmed = editingItem.comment.trim()
    if (!trimmed) {
      setEditError('Comment cannot be empty.')
      return
    }

    setSavingEdit(true)
    try {
      const payload = editingItem.isReply
        ? { comment: trimmed }
        : { rating: editingItem.rating, comment: trimmed }
      await api.patch(`/api/reviews/${editingItem.id}`, payload)
      setEditingItem(null)
      setReloadCount((c) => c + 1)
      toast.success(editingItem.isReply ? 'Reply updated.' : 'Review updated.')
    } catch (err) {
      setEditError(err.message || 'Unable to update.')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await api.delete(`/api/reviews/${deleteTarget.id}`)
      setDeleteTarget(null)
      setReloadCount((c) => c + 1)
      toast.success(
        deleteTarget.isReply ? 'Reply deleted.' : 'Review deleted.',
      )
    } catch (err) {
      toast.error(err.message || 'Unable to delete.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <h2>Attendee reviews</h2>
        <span
          className="tabular"
          style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-secondary)' }}
        >
          {fetchState.pagination.total}{' '}
          {fetchState.pagination.total === 1 ? 'review' : 'reviews'}
        </span>
      </CardHeader>

      <CardBody>
        {isAuthenticated ? (
          !hasOwnReviewInList && (
            <form className="ed-review-form" onSubmit={handleCreateReview}>
              {createError && (
                <Alert tone="danger" role="alert">
                  {createError}
                </Alert>
              )}

              <StarPicker
                value={rating}
                onChange={setRating}
                disabled={creating}
              />

              <Textarea
                label="Write a review"
                placeholder="Share your experience (confirmed ticket holders). Mention someone with @email@example.com."
                maxLength={1000}
                value={comment}
                disabled={creating}
                onChange={(e) => {
                  setComment(e.target.value)
                  if (createError) setCreateError('')
                }}
              />

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 'var(--space-3)',
                }}
              >
                <span className="ed-char-count tabular">
                  {comment.length} / 1000
                </span>
                <Button type="submit" size="sm" loading={creating}>
                  Post review
                </Button>
              </div>
            </form>
          )
        ) : (
          <p
            style={{
              color: 'var(--ink-secondary)',
              marginBottom: 'var(--space-4)',
            }}
          >
            <Link to="/login">Sign in</Link> with a confirmed booking to leave a review.
          </p>
        )}

        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <Skeleton width="35%" height="1rem" />
            <Skeleton width="90%" height="0.875rem" />
            <Skeleton width="70%" height="0.875rem" />
          </div>
        ) : fetchState.error ? (
          <Alert tone="danger" role="alert">
            <p>{fetchState.error}</p>
            <div style={{ marginTop: '0.5rem' }}>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setReloadCount((c) => c + 1)}
              >
                Retry
              </Button>
            </div>
          </Alert>
        ) : reviews.length === 0 ? (
          <EmptyState
            title="No reviews yet"
            description="Attendees with a confirmed booking can share the first review."
          />
        ) : (
          <>
            <div className="ed-review-list">
              {reviews.map((review) => {
                const canManageReview = Boolean(
                  user && (isAdmin || user.id === review.userId),
                )
                const isEditingReview =
                  editingItem?.id === review.id && !editingItem.isReply
                const replies = Array.isArray(review.replies)
                  ? review.replies
                  : []
                const canReplyHere = canReplyToEvent && replies.length === 0

                return (
                  <article key={review.id} className="ed-review-item">
                    <div className="ed-review-item__header">
                      <div className="ed-review-item__author">
                        <span>{review.user?.name || 'Attendee'}</span>
                        {review.user?.role && (
                          <StatusBadge status={review.user.role} />
                        )}
                        {typeof review.rating === 'number' && (
                          <StarDisplay rating={review.rating} />
                        )}
                        <span className="ed-review-item__time">
                          {formatRelativeTime(review.createdAt)}
                        </span>
                      </div>

                      <div className="ed-review-item__actions">
                        {canReplyHere && (
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={
                              <MessageSquareReply size={14} aria-hidden="true" />
                            }
                            onClick={() => {
                              setReplyingToId((prev) =>
                                prev === review.id ? null : review.id,
                              )
                              setReplyComment('')
                              setReplyError('')
                            }}
                          >
                            Reply
                          </Button>
                        )}
                        {canManageReview && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label="Edit review"
                              onClick={() => {
                                setEditError('')
                                setEditingItem({
                                  id: review.id,
                                  isReply: false,
                                  rating: review.rating || 5,
                                  comment: review.comment,
                                })
                              }}
                            >
                              <Pencil size={14} aria-hidden="true" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label="Delete review"
                              onClick={() =>
                                setDeleteTarget({
                                  id: review.id,
                                  isReply: false,
                                })
                              }
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>

                    {isEditingReview ? (
                      <form
                        className="ed-review-edit-form"
                        onSubmit={handleSaveEdit}
                      >
                        {editError && (
                          <Alert tone="danger" role="alert">
                            {editError}
                          </Alert>
                        )}
                        <StarPicker
                          value={editingItem.rating}
                          onChange={(nextRating) =>
                            setEditingItem((prev) => ({
                              ...prev,
                              rating: nextRating,
                            }))
                          }
                          disabled={savingEdit}
                        />
                        <Textarea
                          label="Edit comment"
                          maxLength={1000}
                          value={editingItem.comment}
                          disabled={savingEdit}
                          onChange={(e) =>
                            setEditingItem((prev) => ({
                              ...prev,
                              comment: e.target.value,
                            }))
                          }
                        />
                        <div className="ed-inline-actions">
                          <Button type="submit" size="sm" loading={savingEdit}>
                            Save changes
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            disabled={savingEdit}
                            onClick={() => setEditingItem(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <p className="ed-review-item__comment">
                        {review.comment}
                      </p>
                    )}

                    {replyingToId === review.id && (
                      <form
                        className="ed-reply-form"
                        onSubmit={(e) => handlePostReply(e, review.id)}
                      >
                        {replyError && (
                          <Alert tone="danger" role="alert">
                            {replyError}
                          </Alert>
                        )}
                        <Textarea
                          label="Organizer reply"
                          placeholder="Respond to this attendee review..."
                          maxLength={1000}
                          value={replyComment}
                          disabled={replying}
                          onChange={(e) => {
                            setReplyComment(e.target.value)
                            if (replyError) setReplyError('')
                          }}
                        />
                        <div className="ed-inline-actions">
                          <Button type="submit" size="sm" loading={replying}>
                            Post reply
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            disabled={replying}
                            onClick={() => setReplyingToId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </form>
                    )}

                    {replies.map((reply) => {
                      const canManageReply = Boolean(
                        user && (isAdmin || user.id === reply.userId),
                      )
                      const isEditingReply =
                        editingItem?.id === reply.id && editingItem.isReply

                      return (
                        <div key={reply.id} className="ed-review-reply">
                          <div className="ed-review-item__header">
                            <div className="ed-review-item__author">
                              <span>{reply.user?.name || 'Organizer'}</span>
                              {reply.user?.role && (
                                <StatusBadge status={reply.user.role} />
                              )}
                              <span className="ed-review-item__time">
                                {formatRelativeTime(reply.createdAt)}
                              </span>
                            </div>

                            {canManageReply && (
                              <div className="ed-review-item__actions">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  aria-label="Edit reply"
                                  onClick={() => {
                                    setEditError('')
                                    setEditingItem({
                                      id: reply.id,
                                      isReply: true,
                                      comment: reply.comment,
                                    })
                                  }}
                                >
                                  <Pencil size={14} aria-hidden="true" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  aria-label="Delete reply"
                                  onClick={() =>
                                    setDeleteTarget({
                                      id: reply.id,
                                      isReply: true,
                                    })
                                  }
                                >
                                  <Trash2 size={14} aria-hidden="true" />
                                </Button>
                              </div>
                            )}
                          </div>

                          {isEditingReply ? (
                            <form
                              className="ed-review-edit-form"
                              onSubmit={handleSaveEdit}
                            >
                              {editError && (
                                <Alert tone="danger" role="alert">
                                  {editError}
                                </Alert>
                              )}
                              <Textarea
                                label="Edit reply"
                                maxLength={1000}
                                value={editingItem.comment}
                                disabled={savingEdit}
                                onChange={(e) =>
                                  setEditingItem((prev) => ({
                                    ...prev,
                                    comment: e.target.value,
                                  }))
                                }
                              />
                              <div className="ed-inline-actions">
                                <Button
                                  type="submit"
                                  size="sm"
                                  loading={savingEdit}
                                >
                                  Save reply
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  disabled={savingEdit}
                                  onClick={() => setEditingItem(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </form>
                          ) : (
                            <p className="ed-review-item__comment">
                              {reply.comment}
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </article>
                )
              })}
            </div>

            <div style={{ marginTop: 'var(--space-4)' }}>
              <Pagination
                page={fetchState.pagination.page}
                totalPages={fetchState.pagination.totalPages}
                total={fetchState.pagination.total}
                limit={fetchState.pagination.limit}
                onPageChange={setPage}
              />
            </div>
          </>
        )}
      </CardBody>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.isReply ? 'Delete reply?' : 'Delete review?'}
        description={
          deleteTarget?.isReply
            ? 'Remove this organizer reply permanently?'
            : 'Delete this review? Any reply attached to it will also be removed.'
        }
        confirmLabel="Delete"
        tone="danger"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </Card>
  )
}
