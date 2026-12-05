import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  Flame,
  Layers,
  Plus,
} from 'lucide-react'
import { useDuezy } from '../context/DuezyContext'
import {
  formatShortDate,
  formatTime12h,
  getGreeting,
  isTodayDate,
  toISODate,
} from '../utils/date'

export default function DashboardPage() {
  const {
    profile,
    assignments,
    subjects,
    focusSessions,
    loading,
    dataError,
    assignmentLoadError,
    toggleAssignmentComplete,
    openQuickAdd,
  } = useDuezy()
  const navigate = useNavigate()
  const prefersReduced = useReducedMotion()
  const useMobileAnimation = typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches
  const [localTodayISO, setLocalTodayISO] = useState(() => toISODate(new Date()))

  useEffect(() => {
    let midnightTimer: number | null = null

    const updateDateAndSchedule = () => {
      const now = new Date()
      const todayKey = toISODate(now)
      setLocalTodayISO((previous) => previous === todayKey ? previous : todayKey)

      const nextLocalMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
      )
      midnightTimer = window.setTimeout(
        updateDateAndSchedule,
        Math.max(1, nextLocalMidnight.getTime() - now.getTime()),
      )
    }

    const resyncClock = () => {
      if (midnightTimer !== null) window.clearTimeout(midnightTimer)
      updateDateAndSchedule()
    }
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') resyncClock()
    }

    updateDateAndSchedule()
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('focus', resyncClock)
    window.addEventListener('pageshow', resyncClock)

    return () => {
      if (midnightTimer !== null) window.clearTimeout(midnightTimer)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('focus', resyncClock)
      window.removeEventListener('pageshow', resyncClock)
    }
  }, [])

  const today = new Date()
  const todayISO = localTodayISO
  const localWeekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  localWeekStart.setDate(localWeekStart.getDate() - ((localWeekStart.getDay() + 6) % 7))
  const localWeekEnd = new Date(localWeekStart)
  localWeekEnd.setDate(localWeekEnd.getDate() + 7)
  const localWeekStartISO = toISODate(localWeekStart)
  const localWeekEndISO = toISODate(localWeekEnd)
  const firstName = (profile.displayName || 'Alex').split(' ')[0]

  const stats = useMemo(() => {
    const active = assignments.filter((a) => !a.archived)
    const dueToday = active.filter(
      (a) => a.status !== 'completed' && isTodayDate(a.deadlineDate, todayISO),
    ).length
    const upcoming = active.filter(
      (a) => a.status !== 'completed' && a.deadlineDate > todayISO,
    ).length
    const completed = active.filter((a) => a.status === 'completed').length
    const assignmentsDueThisWeek = active.filter(
      (assignment) =>
        assignment.deadlineDate >= localWeekStartISO &&
        assignment.deadlineDate < localWeekEndISO,
    )
    const completedDueThisWeek = assignmentsDueThisWeek.filter(
      (assignment) => assignment.status === 'completed',
    ).length
    const weeklyProgressPct = assignmentsDueThisWeek.length > 0
      ? Math.round((completedDueThisWeek / assignmentsDueThisWeek.length) * 100)
      : 0
    return { dueToday, upcoming, completed, weeklyProgressPct }
  }, [assignments, todayISO, localWeekStartISO, localWeekEndISO])

  const focusTasks = useMemo(() => {
    const pending = assignments
      .filter((a) => !a.archived && a.status !== 'completed')
      .sort((a, b) => a.deadlineDate.localeCompare(b.deadlineDate))
    return pending.slice(0, 5)
  }, [assignments])

  const streakData = useMemo(() => {
    const getDateKey = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

    const dailyMinutes = new Map<string, number>()

    focusSessions
      .filter((session) => session.mode === 'focus')
      .forEach((session) => {
        const completedDate = new Date(session.completedAt)

        if (!Number.isNaN(completedDate.getTime())) {
          const key = getDateKey(completedDate)
          const previousMinutes = dailyMinutes.get(key) ?? 0

          dailyMinutes.set(
            key,
            previousMinutes + session.durationMinutes,
          )
        }
      })

    const [year, month, day] = localTodayISO.split('-').map(Number)
    const today = new Date(year, month - 1, day)
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    const todayKey = getDateKey(today)
    const yesterdayKey = getDateKey(yesterday)

    let streakDays = 0

    // Start from today if it qualifies; otherwise, check yesterday.
    const startDate = (dailyMinutes.get(todayKey) ?? 0) >= 20
      ? today
      : (dailyMinutes.get(yesterdayKey) ?? 0) >= 20
        ? yesterday
        : null

    if (startDate) {
      const cursor = new Date(startDate)

      while ((dailyMinutes.get(getDateKey(cursor)) ?? 0) >= 20) {
        streakDays++
        cursor.setDate(cursor.getDate() - 1)
      }
    }

    // Actual study minutes for the last seven calendar days.
    const weeklyMinutes = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today)
      date.setDate(today.getDate() - (6 - index))
      return dailyMinutes.get(getDateKey(date)) ?? 0
    })

    const maxMinutes = Math.max(60, ...weeklyMinutes)

    const weeklyBars = weeklyMinutes.map((minutes) => ({
      minutes,
      height: minutes === 0
        ? 4
        : Math.max(8, Math.round((minutes / maxMinutes) * 100)),
    }))

    return { streakDays, weeklyBars }
  }, [focusSessions, localTodayISO])

  const streakDays = streakData.streakDays

  // Mini calendar matrix for current month
  const miniCal = useMemo(() => {
    const year = today.getFullYear()
    const month = today.getMonth()
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const cells: (number | null)[] = []
    for (let i = 0; i < firstDay; i++) cells.push(null)
    for (let d = 1; d <= daysInMonth; d++) cells.push(d)
    return {
      label: today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      todayNum: today.getDate(),
      cells,
    }
  }, [localTodayISO])

  const ringRadius = 46
  const ringCirc = 2 * Math.PI * ringRadius
  const progressPct = loading || assignmentLoadError
    ? null
    : stats.weeklyProgressPct
  const ringOffset = ringCirc - ((progressPct ?? 0) / 100) * ringCirc

  const dateBadge = today.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })

  const stagger = (delay: number) =>
    prefersReduced
      ? {}
      : {
          // Keep the mobile entrance in place to avoid visible content jumping
          // as the staggered cards appear. Desktop keeps its original lift.
          initial: { opacity: 0, y: useMobileAnimation ? 0 : 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] },
        }

  return (
    <div className="space-y-6">
      {dataError && (
        <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm leading-5 text-rose-200">
          Some saved Duezy data could not be loaded: {dataError}
        </p>
      )}
      {/* Greeting Header */}
      <motion.header
        {...stagger(0.05)}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1"
      >
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            {getGreeting(today)}, {firstName}.
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Let&apos;s make today count.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => openQuickAdd()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full duezy-btn-primary text-xs font-medium active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Task
          </button>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full duezy-glass text-xs text-slate-300">
            <CalendarIcon className="w-3.5 h-3.5 text-sky-400" />
            <span>{dateBadge}</span>
          </div>
        </div>
      </motion.header>

      {/* Main Dashboard Grid matching reference */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Weekly Progress Ring */}
        <motion.div
          {...stagger(0.12)}
          className="lg:col-span-2 duezy-glass duezy-dashboard-float duezy-dashboard-float-b rounded-2xl p-5 flex flex-col items-center justify-center min-h-[210px]"
        >
          <div className="relative w-28 h-28 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 112 112">
              <defs>
                <linearGradient id="dash-progress-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#2563EB" />
                </linearGradient>
              </defs>
              <circle
                cx="56"
                cy="56"
                r={ringRadius}
                stroke="rgba(59, 130, 246, 0.14)"
                strokeWidth="8"
                fill="none"
              />
              <motion.circle
                cx="56"
                cy="56"
                r={ringRadius}
                stroke="url(#dash-progress-grad)"
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={ringCirc}
                initial={prefersReduced ? false : { strokeDashoffset: ringCirc }}
                animate={{ strokeDashoffset: ringOffset }}
                transition={{ duration: prefersReduced ? 0 : 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
                className="dash-progress-ring"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xl font-semibold text-white">
                {progressPct === null ? '—' : `${progressPct}%`}
              </span>
              <span className="text-[10px] text-slate-400 leading-tight mt-0.5">
                {loading ? 'Loading…' : assignmentLoadError ? 'Unavailable' : 'Weekly Progress'}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Center: 3 KPI Cards + Today's Focus */}
        <div className="lg:col-span-7 space-y-5">
          {/* 3 KPI Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <motion.button
              type="button"
              onClick={() => navigate('/tasks')}
              {...stagger(0.16)}
              className="duezy-glass duezy-dashboard-float duezy-dashboard-float-a rounded-2xl p-4 sm:p-5 flex items-center justify-between text-left group"
            >
              <div>
                <p className="text-xs text-slate-400 font-medium">Due Today</p>
                <p className="text-3xl font-semibold text-white mt-1.5 tabular-nums">
                  {stats.dueToday}
                </p>
              </div>
              <div className="duezy-dashboard-kpi-icon w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-400/20 flex items-center justify-center text-sky-400 group-hover:scale-105 transition-transform">
                <CalendarIcon className="w-5 h-5" />
              </div>
            </motion.button>

            <motion.button
              type="button"
              onClick={() => navigate('/tasks')}
              {...stagger(0.2)}
              className="duezy-glass duezy-dashboard-float duezy-dashboard-float-c rounded-2xl p-4 sm:p-5 flex items-center justify-between text-left group"
            >
              <div>
                <p className="text-xs text-slate-400 font-medium">Upcoming</p>
                <p className="text-3xl font-semibold text-white mt-1.5 tabular-nums">
                  {stats.upcoming}
                </p>
              </div>
              <div className="duezy-dashboard-kpi-icon w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-400/20 flex items-center justify-center text-blue-400 group-hover:scale-105 transition-transform">
                <Layers className="w-5 h-5" />
              </div>
            </motion.button>

            <motion.button
              type="button"
              onClick={() => navigate('/tasks')}
              {...stagger(0.24)}
              className="duezy-glass duezy-dashboard-float duezy-dashboard-float-b rounded-2xl p-4 sm:p-5 flex items-center justify-between text-left group"
            >
              <div>
                <p className="text-xs text-slate-400 font-medium">Completed</p>
                <p className="text-3xl font-semibold text-white mt-1.5 tabular-nums">
                  {stats.completed}
                </p>
              </div>
              <div className="duezy-dashboard-kpi-icon w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/20 flex items-center justify-center text-sky-400 group-hover:scale-105 transition-transform">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </motion.button>
          </div>

          {/* Today's Focus List */}
          <motion.section
            {...stagger(0.28)}
            className="duezy-glass duezy-dashboard-float duezy-dashboard-float-a rounded-2xl p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">Today&apos;s Focus</h2>
              <button
                type="button"
                onClick={() => navigate('/tasks')}
                className="text-xs text-sky-400 hover:text-sky-300 transition-colors"
              >
                View all
              </button>
            </div>

            {focusTasks.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-slate-400">
                  All caught up! Add an assignment to plan your focus.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-blue-500/10">
                {focusTasks.map((task) => {
                  const subj = subjects.find((s) => s.id === task.subjectId)
                  const isDueToday = isTodayDate(task.deadlineDate, todayISO)
                  const dueLabel = isDueToday
                    ? `Today, ${formatTime12h(task.deadlineTime)}`
                    : `${formatShortDate(task.deadlineDate)}, ${formatTime12h(task.deadlineTime)}`
                  const isHigh = task.priority === 'high' || task.priority === 'urgent'

                  return (
                    <div
                      key={task.id}
                      className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 group hover:bg-blue-500/[0.04] -mx-2 px-2 rounded-xl transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => toggleAssignmentComplete(task.id)}
                          aria-label={`Mark ${task.title} complete`}
                          className="w-4 h-4 rounded-full border border-slate-500 hover:border-sky-400 flex items-center justify-center shrink-0 transition-all group-hover:shadow-[0_0_10px_rgba(56,189,248,0.4)]"
                        >
                          <Check className="w-2.5 h-2.5 text-sky-400 opacity-0 hover:opacity-100 transition-opacity" />
                        </button>
                        <span className="text-sm font-medium text-slate-100 truncate">
                          {task.title}
                        </span>
                        {subj && (
                          <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-blue-500/15 border border-blue-400/20 text-[11px] font-medium text-sky-300 shrink-0">
                            {subj.code || subj.name}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-slate-400">
                          <CalendarIcon className="w-3 h-3 text-slate-500" />
                          {dueLabel}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                            isHigh
                              ? 'bg-blue-600/25 text-sky-300 border border-blue-400/30'
                              : 'bg-slate-800/80 text-slate-300 border border-slate-700/60'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isHigh ? 'bg-sky-400' : 'bg-blue-400'
                            }`}
                          />
                          {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </motion.section>
        </div>

        {/* Right: Mini Calendar + Study Streak */}
        <div className="lg:col-span-3 space-y-5">
          {/* Mini Calendar */}
          <motion.div
            {...stagger(0.24)}
            onClick={() => navigate('/calendar')}
            className="duezy-glass duezy-dashboard-float duezy-dashboard-float-c duezy-dashboard-calendar rounded-2xl p-4"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white">{miniCal.label}</h3>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-slate-500 mb-1.5">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-xs">
              {miniCal.cells.map((day, i) => {
                const isToday = day === miniCal.todayNum
                return (
                  <div
                    key={i}
                    className={`h-7 flex items-center justify-center rounded-full transition-colors ${
                      day === null
                        ? ''
                        : isToday
                          ? 'bg-blue-500 text-white font-semibold shadow-[0_0_14px_rgba(59,130,246,0.85)]'
                          : 'duezy-dashboard-calendar-day text-slate-300'
                    }`}
                  >
                    {day ?? ''}
                  </div>
                )
              })}
            </div>
          </motion.div>

          {/* Study Streak */}
          <motion.div
            {...stagger(0.32)}
            className="duezy-glass duezy-dashboard-float duezy-dashboard-float-b rounded-2xl p-4 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-500/15 border border-blue-400/25 flex items-center justify-center text-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.25)]">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-300">Study Streak</p>
                <p className="text-base font-semibold text-white">
                  {streakDays} {streakDays === 1 ? 'day' : 'days'}
                </p>
              </div>
            </div>

            {/* Ascending glowing blue bars */}
            <div className="flex items-end gap-1 h-9">
              {streakData.weeklyBars.map((bar, idx) => (
                <motion.span
                  key={idx}
                  title={`${bar.minutes} focused minutes`}
                  initial={prefersReduced ? undefined : { scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  style={{ height: `${bar.height}%`, transformOrigin: 'bottom' }}
                  transition={{ duration: 0.6, delay: 0.35 + idx * 0.06 }}
                  className="w-1.5 rounded-full bg-gradient-to-t from-blue-600 to-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.4)]"
                />
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
