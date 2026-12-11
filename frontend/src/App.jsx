import { ClipboardList, Shield } from 'lucide-react'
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
