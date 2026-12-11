import { Card } from './Card.jsx'

export function Skeleton({
  width = '100%',
  height = '1rem',
  radius,
  className = '',
}) {
  return (
    <span
      className={`ed-skeleton ${className}`.trim()}
      style={{
        width,
        height,
        ...(radius ? { borderRadius: radius } : {}),
      }}
      aria-hidden="true"
    />
  )
}

export function SkeletonCard({ lines = 3 }) {
  return (
    <Card>
      <div className="ed-skeleton-card" aria-hidden="true">
        <Skeleton width="42%" height="0.875rem" />
        <Skeleton width="78%" height="1.25rem" />
        {Array.from({ length: lines }).map((_, idx) => (
          <Skeleton
            key={idx}
            width={idx === lines - 1 ? '60%' : '100%'}
            height="0.875rem"
          />
        ))}
      </div>
    </Card>
  )
}
