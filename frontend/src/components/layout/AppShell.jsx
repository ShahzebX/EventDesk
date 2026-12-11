import { useState } from 'react'
import {
  Bell,
  Calendar,
  LogOut,
  Menu,
  Shield,
  Ticket,
  User,
  Wrench,
  X,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/authContext.js'
import { useNotifications } from '../../context/notificationContext.js'
import { Button, StatusBadge, useToast } from '../ui/index.js'

function getNavClass(isActive, forceActive = false) {
  return `ed-nav__link ${isActive || forceActive ? 'ed-nav__link--active' : ''}`.trim()
}

function getMobileNavClass(isActive, forceActive = false) {
  return `ed-mobile-drawer__link ${isActive || forceActive ? 'ed-mobile-drawer__link--active' : ''}`.trim()
}

export function AppShell() {
  const { user, isAuthenticated, isOrganizer, isAdmin, logout } = useAuth()
  const { unreadCount } = useNotifications()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const routeKey = `${location.pathname}${location.search}`
  const [openRouteKey, setOpenRouteKey] = useState(null)
  const [signingOut, setSigningOut] = useState(false)

  const mobileOpen = openRouteKey === routeKey

  const navItems = [
    { to: '/events', label: 'Events', icon: Calendar },
    ...(isAuthenticated
      ? [{ to: '/bookings', label: 'My Bookings', icon: Ticket }]
      : []),
    ...(isOrganizer
      ? [{ to: '/organizer/events', label: 'Organizer Studio', icon: Wrench }]
      : []),
    ...(isAdmin
      ? [
          {
            to: '/admin/users',
            label: 'Admin',
            icon: Shield,
            matchPrefix: '/admin',
          },
        ]
      : []),
  ]

  const unreadLabel = unreadCount > 99 ? '99+' : String(unreadCount)

  const handleLogout = async () => {
    setSigningOut(true)
    try {
      await logout()
      toast.info('Signed out.')
      navigate('/events')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="ed-shell">
      <a href="#main-content" className="ed-skip-link">
        Skip to main content
      </a>

      <header className="ed-header">
        <div className="ed-header__inner">
          <div className="ed-header__left">
            <Link to="/events" className="ed-brand">
              <span className="ed-brand__mark" aria-hidden="true">
                <Ticket size={16} />
              </span>
              <span>EventDesk</span>
            </Link>

            <nav className="ed-nav" aria-label="Main navigation">
              {navItems.map((item) => {
                const Icon = item.icon
                const prefixMatch = Boolean(
                  item.matchPrefix &&
                    location.pathname.startsWith(item.matchPrefix),
                )
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      getNavClass(isActive, prefixMatch)
                    }
                  >
                    <Icon size={15} aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </nav>
          </div>

          <div className="ed-header__actions">
            {isAuthenticated ? (
              <>
                <Link
                  to="/notifications"
                  className="ed-bell-link"
                  aria-label={
                    unreadCount > 0
                      ? `Notifications (${unreadCount} unread)`
                      : 'Notifications'
                  }
                >
                  <Bell size={16} aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="ed-bell-badge tabular">{unreadLabel}</span>
                  )}
                </Link>

                <Link to="/profile" className="ed-user-link">
                  <User size={15} aria-hidden="true" />
                  <span className="ed-user-link__name">{user.name}</span>
                  <StatusBadge status={user.role} />
                </Link>

                <Button
                  variant="ghost"
                  size="sm"
                  loading={signingOut}
                  leftIcon={<LogOut size={15} aria-hidden="true" />}
                  onClick={handleLogout}
                >
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link to="/login" className="ed-btn ed-btn--ghost ed-btn--sm">
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="ed-btn ed-btn--primary ed-btn--sm"
                >
                  Create account
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="ed-mobile-toggle"
            aria-expanded={mobileOpen}
            aria-controls="ed-mobile-menu"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            onClick={() =>
              setOpenRouteKey((prev) => (prev === routeKey ? null : routeKey))
            }
          >
            {mobileOpen ? (
              <X size={20} aria-hidden="true" />
            ) : (
              <Menu size={20} aria-hidden="true" />
            )}
          </button>
        </div>

        <div
          id="ed-mobile-menu"
          className={`ed-mobile-drawer ${mobileOpen ? 'ed-mobile-drawer--open' : ''}`.trim()}
        >
          <nav className="ed-mobile-drawer__nav" aria-label="Mobile navigation">
            {navItems.map((item) => {
              const prefixMatch = Boolean(
                item.matchPrefix &&
                  location.pathname.startsWith(item.matchPrefix),
              )
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    getMobileNavClass(isActive, prefixMatch)
                  }
                >
                  <span>{item.label}</span>
                </NavLink>
              )
            })}

            {isAuthenticated && (
              <>
                <NavLink
                  to="/notifications"
                  className={({ isActive }) => getMobileNavClass(isActive)}
                >
                  <span>Notifications</span>
                  {unreadCount > 0 && (
                    <span className="ed-badge ed-badge--accent tabular">
                      {unreadLabel}
                    </span>
                  )}
                </NavLink>
                <NavLink
                  to="/profile"
                  className={({ isActive }) => getMobileNavClass(isActive)}
                >
                  <span>{user.name}</span>
                  <StatusBadge status={user.role} />
                </NavLink>
              </>
            )}
          </nav>

          <div className="ed-mobile-drawer__footer">
            {isAuthenticated ? (
              <Button
                variant="secondary"
                fullWidth
                loading={signingOut}
                leftIcon={<LogOut size={15} aria-hidden="true" />}
                onClick={handleLogout}
              >
                Sign out
              </Button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="ed-btn ed-btn--secondary ed-btn--md ed-btn--full"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="ed-btn ed-btn--primary ed-btn--md ed-btn--full"
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="ed-main">
        <Outlet />
      </main>
    </div>
  )
}
