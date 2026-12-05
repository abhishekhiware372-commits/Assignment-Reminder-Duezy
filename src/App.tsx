
import { Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { BrandLoader } from './components/brand/BrandLoader'
import { useAuth } from './context/AuthContext'

import SignIn from './pages/auth/SignIn'
import SignUp from './pages/auth/SignUp'
import ResetPassword from './pages/auth/ResetPassword'

import DashboardPage from './pages/Dashboard'
import TasksPage from './pages/Tasks'
import CalendarPage from './pages/Calendar'
import SubjectsPage from './pages/Subjects'
import FocusPage from './pages/Focus'
import NotesPage from './pages/Notes'
import AnalyticsPage from './pages/Analytics'
import NotificationsPage from './pages/Notifications'
import SettingsPage from './pages/Settings'

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, error, retrySessionRestore } = useAuth()

  if (loading) {
    return <BrandLoader message="Restoring session..." />
  }

  if (!user && error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--duezy-bg)] px-4 text-[var(--duezy-text)]">
        <section className="w-full max-w-md rounded-2xl border border-[var(--duezy-border)] bg-[var(--duezy-surface)] p-6 shadow-xl">
          <h1 className="text-lg font-semibold text-[var(--duezy-heading)]">Session could not be restored</h1>
          <p role="alert" className="mt-2 break-words text-sm text-rose-600 dark:text-rose-200">{error}</p>
          <button type="button" onClick={() => void retrySessionRestore()} className="mt-5 rounded-xl bg-[var(--duezy-heading)] px-4 py-2.5 text-sm font-medium text-[var(--duezy-bg)] transition hover:opacity-90">Try again</button>
        </section>
      </div>
    )
  }

  if (!user) return <Navigate to="/signin" replace />

  return <AppLayout>{children}</AppLayout>
}

export default function App() {
  return (
    <Routes>
      {/* Public authentication pages */}
      <Route path="/signin" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Protected dashboard */}
      <Route
        path="/"
        element={
          <ProtectedLayout>
            <DashboardPage />
          </ProtectedLayout>
        }
      />

      <Route path="/tasks" element={<ProtectedLayout><TasksPage /></ProtectedLayout>} />
      <Route path="/calendar" element={<ProtectedLayout><CalendarPage /></ProtectedLayout>} />
      <Route path="/subjects" element={<ProtectedLayout><SubjectsPage /></ProtectedLayout>} />
      <Route path="/focus" element={<ProtectedLayout><FocusPage /></ProtectedLayout>} />
      <Route path="/notes" element={<ProtectedLayout><NotesPage /></ProtectedLayout>} />
      <Route path="/analytics" element={<ProtectedLayout><AnalyticsPage /></ProtectedLayout>} />
      <Route path="/notifications" element={<ProtectedLayout><NotificationsPage /></ProtectedLayout>} />
      <Route path="/settings" element={<ProtectedLayout><SettingsPage /></ProtectedLayout>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
