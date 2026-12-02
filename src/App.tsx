
import { Routes, Route, Navigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { AppLayout } from './components/layout/AppLayout'
import { useAuth } from './context/AuthContext'

import SignIn from './pages/auth/SignIn'
import SignUp from './pages/auth/SignUp'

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
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070B16]">
        <Loader2 className="h-7 w-7 animate-spin text-blue-400" />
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
