import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell.jsx'
import { ErrorBoundary } from './components/routing/ErrorBoundary.jsx'
import {
  GuestOnlyRoute,
  ProtectedRoute,
  RoleRoute,
} from './components/routing/RouteGuards.jsx'
import { ToastProvider } from './components/ui/index.js'
import { AuthProvider } from './context/AuthProvider.jsx'
import { NotificationProvider } from './context/NotificationProvider.jsx'
import { NotFoundPage } from './pages/NotFoundPage.jsx'
import { AdminAuditLogsPage } from './pages/admin/AdminAuditLogsPage.jsx'
import { AdminUsersPage } from './pages/admin/AdminUsersPage.jsx'
import { LoginPage } from './pages/auth/LoginPage.jsx'
import { RegisterPage } from './pages/auth/RegisterPage.jsx'
import { BookingDetailPage } from './pages/bookings/BookingDetailPage.jsx'
import { BookingsPage } from './pages/bookings/BookingsPage.jsx'
import { EventDetailPage } from './pages/events/EventDetailPage.jsx'
import { EventsPage } from './pages/events/EventsPage.jsx'
import { NotificationsPage } from './pages/notifications/NotificationsPage.jsx'
import { EventFormPage } from './pages/organizer/EventFormPage.jsx'
import { OrganizerEventsPage } from './pages/organizer/OrganizerEventsPage.jsx'
import { ProfilePage } from './pages/profile/ProfilePage.jsx'

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <NotificationProvider>
            <ErrorBoundary>
              <Routes>
              <Route element={<AppShell />}>
                <Route path="/" element={<Navigate to="/events" replace />} />

                <Route path="/events" element={<EventsPage />} />
                <Route path="/events/:id" element={<EventDetailPage />} />

                <Route element={<GuestOnlyRoute />}>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                </Route>

                <Route element={<ProtectedRoute />}>
                  <Route path="/bookings" element={<BookingsPage />} />
                  <Route path="/bookings/:id" element={<BookingDetailPage />} />
                  <Route
                    path="/notifications"
                    element={<NotificationsPage />}
                  />
                  <Route path="/profile" element={<ProfilePage />} />
                </Route>

                <Route
                  element={<RoleRoute allowedRoles={['ORGANIZER', 'ADMIN']} />}
                >
                  <Route
                    path="/organizer/events"
                    element={<OrganizerEventsPage />}
                  />
                  <Route
                    path="/organizer/events/new"
                    element={<EventFormPage />}
                  />
                  <Route
                    path="/organizer/events/:id/edit"
                    element={<EventFormPage />}
                  />
                </Route>

                <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
                  <Route
                    path="/admin"
                    element={<Navigate to="/admin/users" replace />}
                  />
                  <Route path="/admin/users" element={<AdminUsersPage />} />
                  <Route
                    path="/admin/audit-logs"
                    element={<AdminAuditLogsPage />}
                  />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
            </ErrorBoundary>
          </NotificationProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
