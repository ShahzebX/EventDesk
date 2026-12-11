import { Inbox } from 'lucide-react'

export function EmptyState({
  icon = null,
  title,
  description,
  action = null,
  className = '',
}) {
  return (
    <div className={`ed-empty ${className}`.trim()}>
      <div className="ed-empty__icon" aria-hidden="true">
        {icon || <Inbox size={20} />}
      </div>
      <h3 className="ed-empty__title">{title}</h3>
      {description && <p className="ed-empty__desc">{description}</p>}
      {action && <div>{action}</div>}
    </div>
  )
}
