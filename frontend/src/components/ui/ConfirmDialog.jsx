import { useEffect, useId, useRef } from 'react'
import { Button } from './Button.jsx'

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  const handleBackdropClick = (event) => {
    if (event.target === dialogRef.current && !loading) {
      onCancel?.()
    }
  }

  const handleCancel = (event) => {
    event.preventDefault()
    if (!loading) {
      onCancel?.()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="ed-dialog"
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClick={handleBackdropClick}
      onCancel={handleCancel}
    >
      <div className="ed-dialog__inner">
        <h2 id={titleId} className="ed-dialog__title">
          {title}
        </h2>
        {description && (
          <p id={descId} className="ed-dialog__desc">
            {description}
          </p>
        )}
        <div className="ed-dialog__actions">
          <Button
            variant="secondary"
            disabled={loading}
            onClick={() => onCancel?.()}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            loading={loading}
            onClick={() => onConfirm?.()}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  )
}
