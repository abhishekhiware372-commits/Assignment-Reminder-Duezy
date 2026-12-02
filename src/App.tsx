// src/App.tsx
import { Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import DashboardPage from './pages/Dashboard'
import TasksPage from './pages/Tasks'
import CalendarPage from './pages/Calendar'
import SubjectsPage from './pages/Subjects'
import FocusPage from './pages/Focus'
import NotesPage from './pages/Notes'
import AnalyticsPage from './pages/Analytics'
import NotificationsPage from './pages/Notifications'
import SettingsPage from './pages/Settings'

export default function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/tasks" element={<TasksPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/subjects" element={<SubjectsPage />} />
        <Route path="/focus" element={<FocusPage />} />
        <Route path="/notes" element={<NotesPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        {/* Fallback to dashboard */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  )
}
