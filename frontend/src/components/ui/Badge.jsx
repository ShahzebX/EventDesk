import { formatEnumLabel } from '../../lib/format.js'
import { STATUS_META } from './statusMap.js'

export function Badge({ tone = 'neutral', className = '', children }) {
  return (
    <span className={`ed-badge ed-badge--${tone} ${className}`.trim()}>
      {children}
    </span>
  )
}

export function StatusBadge({ status, className = '' }) {
  const entry = STATUS_META[status] || {
    tone: 'neutral',
    label: formatEnumLabel(status) || 'Unknown',
  }
  return (
    <Badge tone={entry.tone} className={className}>
      {entry.label}
    </Badge>
  )
}
