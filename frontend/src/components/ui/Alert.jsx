import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react'

const ALERT_ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertCircle,
}

export function Alert({
  tone = 'info',
  title = '',
  children,
  onDismiss,
  className = '',
  role = 'status',
}) {
  const Icon = ALERT_ICONS[tone] || Info

  return (
    <div className={`ed-alert ed-alert--${tone} ${className}`.trim()} role={role}>
      <Icon size={18} className="ed-alert__icon" aria-hidden="true" />
      <div className="ed-alert__content">
        {title && <div className="ed-alert__title">{title}</div>}
        <div>{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          className="ed-alert__close"
          onClick={onDismiss}
          aria-label="Dismiss message"
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
