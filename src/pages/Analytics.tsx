import { useMemo } from 'react'
import { BookOpenCheck, Clock3, Flame, Target } from 'lucide-react'
import { useDuezy } from '../context/DuezyContext'

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export default function AnalyticsPage() {
  const { assignments, focusSessions, loading, dataError } = useDuezy()
  const stats = useMemo(() => {
    const today = new Date()
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
    const end = new Date(start); end.setDate(end.getDate() + 7)
    const weekStart = localDateKey(start); const weekEnd = localDateKey(end)
    const dueThisWeek = assignments.filter((item) => !item.archived && item.deadlineDate >= weekStart && item.deadlineDate < weekEnd)
    const completed = dueThisWeek.filter((item) => item.status === 'completed').length
    const weeklyMinutes = focusSessions.filter((session) => session.mode === 'focus' && session.completedAt >= start.toISOString() && session.completedAt < end.toISOString()).reduce((sum, session) => sum + session.durationMinutes, 0)
    const todayKey = localDateKey(today)
    const todayMinutes = focusSessions.filter((session) => session.mode === 'focus' && localDateKey(new Date(session.completedAt)) === todayKey).reduce((sum, session) => sum + session.durationMinutes, 0)
    return { dueCount: dueThisWeek.length, completed, weeklyMinutes, todayMinutes, sessions: focusSessions.filter((session) => session.mode === 'focus').length }
  }, [assignments, focusSessions])

  const cards = [
    { label: 'Focus time this week', value: `${Math.floor(stats.weeklyMinutes / 60)}h ${stats.weeklyMinutes % 60}m`, icon: Clock3 },
    { label: "Today's focus", value: `${stats.todayMinutes} min`, icon: Flame },
    { label: 'Completed this week', value: `${stats.completed} / ${stats.dueCount}`, icon: BookOpenCheck },
    { label: 'Focus sessions', value: String(stats.sessions), icon: Target },
  ]

  return <div className="mx-auto max-w-5xl space-y-6 pt-1">
    <header>
      <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Analytics</h1>
      <p className="mt-1 text-sm text-slate-400">A view of your saved study and assignment progress.</p>
    </header>
    {dataError && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">Some saved data could not be loaded: {dataError}</p>}
    {loading ? <p className="text-sm text-slate-400">Loading your progress…</p> : <div className="grid gap-4 sm:grid-cols-2">
      {cards.map(({ label, value, icon: Icon }) => <article key={label} className="duezy-glass rounded-2xl p-5">
        <Icon className="h-5 w-5 text-sky-400" />
        <p className="mt-4 text-sm text-slate-400">{label}</p>
        <p className="mt-1 text-2xl font-semibold text-white">{value}</p>
      </article>)}
    </div>}
  </div>
}
