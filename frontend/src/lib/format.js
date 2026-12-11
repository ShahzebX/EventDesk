const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const shortDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

const shortTimeFormatter = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
})

export function formatPrice(cents) {
  if (cents === 0) return 'Free'
  if (typeof cents !== 'number' || Number.isNaN(cents)) return '—'
  return currencyFormatter.format(cents / 100)
}

export function formatDateTime(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return dateTimeFormatter.format(date)
}

export function formatDateRange(startsAt, endsAt) {
  if (!startsAt) return '—'
  const start = new Date(startsAt)
  if (Number.isNaN(start.getTime())) return '—'

  if (!endsAt) return dateTimeFormatter.format(start)

  const end = new Date(endsAt)
  if (Number.isNaN(end.getTime())) return dateTimeFormatter.format(start)

  const sameDay =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    start.getDate() === end.getDate()

  if (sameDay) {
    return `${shortDateFormatter.format(start)}, ${shortTimeFormatter.format(start)} – ${shortTimeFormatter.format(end)}`
  }

  return `${dateTimeFormatter.format(start)} – ${dateTimeFormatter.format(end)}`
}

export function formatRelativeTime(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  const ms = date.getTime()
  if (Number.isNaN(ms)) return '—'

  const diffSeconds = Math.round((ms - Date.now()) / 1000)
  const absSeconds = Math.abs(diffSeconds)
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

  if (absSeconds < 60) return rtf.format(diffSeconds, 'second')
  const diffMinutes = Math.round(diffSeconds / 60)
  if (Math.abs(diffMinutes) < 60) return rtf.format(diffMinutes, 'minute')
  const diffHours = Math.round(diffMinutes / 60)
  if (Math.abs(diffHours) < 24) return rtf.format(diffHours, 'hour')
  const diffDays = Math.round(diffHours / 24)
  if (Math.abs(diffDays) < 30) return rtf.format(diffDays, 'day')
  return shortDateFormatter.format(date)
}

export function formatEnumLabel(value) {
  if (!value || typeof value !== 'string') return ''
  return value
    .toLowerCase()
    .split('_')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join(' ')
}
