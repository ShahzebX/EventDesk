import {
  Bell,
  Calendar,
  ClipboardList,
  Shield,
  Ticket,
  User,
  Wrench,
} from 'lucide-react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell.jsx'
import {
  GuestOnlyRoute,
  ProtectedRoute,
  RoleRoute,
} from './components/routing/RouteGuards.jsx'
import { ToastProvider } from './components/ui/index.js'
import { AuthProvider } from './context/AuthProvider.jsx'
import { NotificationProvider } from './context/NotificationProvider.jsx'
import { NotFoundPage } from './pages/NotFoundPage.jsx'
import { PhasePlaceholderPage } from './pages/PhasePlaceholderPage.jsx'
import { LoginPage } from './pages/auth/LoginPage.jsx'
import { RegisterPage } from './pages/auth/RegisterPage.jsx'

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <NotificationProvider>
            <Routes>
              <Route element={<AppShell />}>
                <Route path="/" element={<Navigate to="/events" replace />} />

                <Route
                  path="/events"
                  element={
                    <PhasePlaceholderPage
                      title="Events"
                      phaseLabel="Event catalog arrives in Phase 3"
                      description="Filterable published events with live ticket availability and sorting."
                      icon={<Calendar size={20} />}
                    />
                  }
                />

                <Route
                  path="/events/:id"
                  element={
                    <PhasePlaceholderPage
                      title="Event Details"
                      phaseLabel="Event details & live booking arrive in Phase 3"
                      description="Real-time Socket.IO ticket inventory, booking form, and verified reviews."
                      icon={<Ticket size={20} />}
                      actionTo="/events"
                      actionLabel="Back to events"
                    />
                  }
                />

                <Route element={<GuestOnlyRoute />}>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                </Route>

                <Route element={<ProtectedRoute />}>
                  <Route
                    path="/bookings"
                    element={
                      <PhasePlaceholderPage
                        title="My Bookings"
                        phaseLabel="Bookings history arrives in Phase 3"
                        description="Review confirmed and cancelled reservations or cancel tickets."
                        icon={<Ticket size={20} />}
                      />
                    }
                  />
                  <Route
                    path="/notifications"
                    element={
                      <PhasePlaceholderPage
                        title="Notifications"
                        phaseLabel="Notification center arrives in Phase 5"
                        description="Real-time alerts with read/unread filtering and type filters."
                        icon={<Bell size={20} />}
                      />
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <PhasePlaceholderPage
                        title="Profile & Security"
                        phaseLabel="Profile settings arrive in Phase 5"
                        description="Update your display name, email address, and password."
                        icon={<User size={20} />}
                      />
                    }
                  />
                </Route>

                <Route
                  element={<RoleRoute allowedRoles={['ORGANIZER', 'ADMIN']} />}
                >
                  <Route
                    path="/organizer/events"
                    element={
                      <PhasePlaceholderPage
                        title="Organizer Studio"
                        phaseLabel="Organizer studio arrives in Phase 4"
                        description="Create draft events, adjust ticket capacity, publish, or cancel events."
                        icon={<Wrench size={20} />}
                      />
                    }
                  />
                </Route>

                <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
                  <Route
                    path="/admin/users"
                    element={
                      <PhasePlaceholderPage
                        title="User Administration"
                        phaseLabel="Admin user console arrives in Phase 6"
                        description="Manage user roles, active status, and soft deletions."
                        icon={<Shield size={20} />}
                      />
                    }
                  />
                  <Route
                    path="/admin/audit-logs"
                    element={
                      <PhasePlaceholderPage
                        title="Audit Logs"
                        phaseLabel="Audit log viewer arrives in Phase 6"
                        description="Inspect actor actions, entity types, and JSON metadata."
                        icon={<ClipboardList size={20} />}
                      />
                    }
                  />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </NotificationProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
