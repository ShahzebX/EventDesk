import { ShieldAlert } from 'lucide-react'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/authContext.js'
import { EmptyState, SkeletonCard } from '../ui/index.js'

function RouteLoadingState() {
  return (
    <div className="ed-route-loading" aria-label="Loading session">
      <SkeletonCard lines={3} />
    </div>
  )
}

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) return <RouteLoadingState />

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}

export function RoleRoute({ allowedRoles }) {
  const { user, isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) return <RouteLoadingState />

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <EmptyState
        icon={<ShieldAlert size={20} />}
        title="Access restricted"
        description="Your account does not have permission to view this section."
        action={
          <Link to="/events" className="ed-btn ed-btn--primary ed-btn--md">
            Browse events
          </Link>
        }
      />
    )
  }

  return <Outlet />
}

export function GuestOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) return <RouteLoadingState />

  if (isAuthenticated) {
    const fromPath = location.state?.from?.pathname
    const target =
      fromPath && fromPath !== '/login' && fromPath !== '/register'
        ? `${fromPath}${location.state?.from?.search || ''}`
        : '/events'
    return <Navigate to={target} replace />
  }

  return <Outlet />
}
