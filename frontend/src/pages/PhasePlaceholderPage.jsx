import { Calendar } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/ui/index.js'

export function PhasePlaceholderPage({
  title,
  description,
  phaseLabel,
  actionTo,
  actionLabel,
  icon = null,
}) {
  return (
    <section>
      <div className="ed-page-header">
        <div>
          <h1>{title}</h1>
          <p className="ed-page-header__desc">{description}</p>
        </div>
      </div>

      <EmptyState
        icon={icon || <Calendar size={20} />}
        title={phaseLabel}
        description={description}
        action={
          actionTo && actionLabel ? (
            <Link to={actionTo} className="ed-btn ed-btn--secondary ed-btn--md">
              {actionLabel}
            </Link>
          ) : null
        }
      />
    </section>
  )
}
