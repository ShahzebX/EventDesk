import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/ui/index.js'

export function NotFoundPage() {
  return (
    <section>
      <EmptyState
        icon={<Compass size={20} />}
        title="Page not found"
        description="The route you requested does not exist on EventDesk."
        action={
          <Link to="/events" className="ed-btn ed-btn--primary ed-btn--md">
            Return to events
          </Link>
        }
      />
    </section>
  )
}
