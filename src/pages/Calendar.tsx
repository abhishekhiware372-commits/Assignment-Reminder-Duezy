import { useCallback, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Plus,
} from 'lucide-react'
import { useDuezy } from '../context/DuezyContext'
import { Assignment } from '../types/duezy'
import { AssignmentModal } from '../components/tasks/AssignmentModal'
import { CalendarEntrance } from '../components/calendar/CalendarEntrance'
import { ExamsPanel } from '../components/calendar/ExamsPanel'
import {
  formatReadableDate,
  formatShortDate,
  formatTime12h,
  isTodayDate,
  toISODate,
} from '../utils/date'

type CalendarView = 'month' | 'week' | 'day'

function generateMonthMatrix(year: number, month: number): (string | null)[][] {
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const weeks: (string | null)[][] = []
  let week: (string | null)[] = []

  for (let i = 0; i < firstDay; i++) week.push(null)
  for (let day = 1; day <= daysInMonth; day++) {
    week.push(toISODate(new Date(year, month, day)))
    if (week.length === 7) {
      weeks.push(week)
      week = []
    }
  }
  if (week.length) {
    while (week.length < 7) week.push(null)
    weeks.push(week)
  }
  return weeks
}

export default function CalendarPage() {
  const today = new Date()
  const todayISO = toISODate(today)
  const [currentYear, setCurrentYear] = useState(today.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(today.getMonth())
  const [selectedDate, setSelectedDate] = useState<string>(todayISO)
  const [view, setView] = useState<CalendarView>('month')
  const [modalOpen, setModalOpen] = useState(false)
  const [examsOpen, setExamsOpen] = useState(false)

  const { assignments, toggleAssignmentComplete } = useDuezy()
  const prefersReduced = useReducedMotion()

  const [showEntrance, setShowEntrance] = useState<boolean>(() => !prefersReduced)
  const [calendarRevealed, setCalendarRevealed] = useState<boolean>(() => Boolean(prefersReduced))

  const handleRevealStart = useCallback(() => {
    setCalendarRevealed(true)
  }, [])

  const handleEntranceComplete = useCallback(() => {
    setShowEntrance(false)
    setCalendarRevealed(true)
  }, [])

  const monthMatrix = useMemo(
    () => generateMonthMatrix(currentYear, currentMonth),
    [currentYear, currentMonth],
  )

  const assignmentsByDate = useMemo(() => {
    const map: Record<string, Assignment[]> = {}
    assignments
      .filter((a) => !a.archived)
      .forEach((a) => {
        if (!map[a.deadlineDate]) map[a.deadlineDate] = []
        map[a.deadlineDate].push(a)
      })
    return map
  }, [assignments])

  const monthSummary = useMemo(() => {
    const active = assignments.filter((a) => !a.archived)
    return {
      dueToday: active.filter((a) => a.status !== 'completed' && isTodayDate(a.deadlineDate, todayISO)).length,
      upcoming: active.filter((a) => a.status !== 'completed' && a.deadlineDate > todayISO).length,
      completed: active.filter((a) => a.status === 'completed').length,
    }
  }, [assignments, todayISO])

  const comingUp = useMemo(() => {
    return assignments
      .filter((a) => !a.archived && a.status !== 'completed' && a.deadlineDate >= todayISO)
      .sort((a, b) => a.deadlineDate.localeCompare(b.deadlineDate))
      .slice(0, 5)
  }, [assignments, todayISO])

  const handlePrev = () => {
    const d = new Date(currentYear, currentMonth - 1, 1)
    setCurrentYear(d.getFullYear())
    setCurrentMonth(d.getMonth())
  }

  const handleNext = () => {
    const d = new Date(currentYear, currentMonth + 1, 1)
    setCurrentYear(d.getFullYear())
    setCurrentMonth(d.getMonth())
  }

  const monthTitle = new Date(currentYear, currentMonth).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const selectedDayTasks = assignmentsByDate[selectedDate] ?? []

  return (
    <>
      {showEntrance && !prefersReduced && (
        <CalendarEntrance
          onRevealStart={handleRevealStart}
          onComplete={handleEntranceComplete}
        />
      )}

      <motion.div
        initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 14 }}
        animate={
          calendarRevealed
            ? { opacity: 1, scale: 1, y: 0 }
            : prefersReduced
              ? { opacity: 1 }
              : { opacity: 0, scale: 0.94, y: 14 }
        }
        transition={{
          duration: prefersReduced ? 0.25 : 0.68,
          ease: [0.22, 1, 0.36, 1],
        }}
        className={`space-y-6 pt-1 ${calendarRevealed ? 'pointer-events-auto' : 'pointer-events-none'}`}
      >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Calendar
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Plan, track and never miss a deadline.
          </p>
        </div>

        {/* View Switcher */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex items-center p-1 rounded-full duezy-glass">
            {(['month', 'week', 'day'] as CalendarView[]).map((v) => {
              const active = view === v
              return (
                <button
                  key={v}
                  type="button"
                  onClick={() => setView(v)}
                  className={`relative px-4 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${
                    active ? 'text-[var(--duezy-btn-selected-text)] font-semibold' : 'text-[var(--duezy-muted)] hover:text-[var(--duezy-heading)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="cal-view-pill"
                      transition={prefersReduced ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 30 }}
                      className="absolute inset-0 rounded-full duezy-btn-selected border border-[var(--duezy-border)] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{v}</span>
                </button>
              )
            })}
          </div>
          <button type="button" aria-expanded={examsOpen} onClick={() => setExamsOpen((open) => !open)} className={`rounded-full px-3.5 py-2 text-xs font-medium transition ${examsOpen ? 'duezy-btn-selected border border-[var(--duezy-border)]' : 'duezy-btn-secondary'}`}>
            {examsOpen ? 'Hide Exams' : 'Manage Exams'}
          </button>
        </div>
      </div>

      {examsOpen && <ExamsPanel />}

      {/* 3-Column Calendar Layout matching reference */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: This Month Summary */}
        <div className="lg:col-span-2 duezy-glass animate-float-b rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-white">This Month</h2>
          <div className="space-y-3.5 text-xs">
            <div className="flex items-center gap-2.5 text-slate-300">
              <CalendarIcon className="w-4 h-4 text-sky-400 shrink-0" />
              <span>
                <strong className="text-white font-semibold">{monthSummary.dueToday}</strong> Due Today
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-300">
              <Layers className="w-4 h-4 text-blue-400 shrink-0" />
              <span>
                <strong className="text-white font-semibold">{monthSummary.upcoming}</strong> Upcoming
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-300">
              <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
              <span>
                <strong className="text-white font-semibold">{monthSummary.completed}</strong> Completed
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="w-full mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl duezy-btn-secondary text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            Add on Date
          </button>
        </div>

        {/* Center: Calendar Grid */}
        <div className="lg:col-span-7 duezy-glass animate-float-a rounded-2xl p-5">
          {/* Month Nav */}
          <div className="flex items-center justify-between mb-5">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous month"
              className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h2 className="text-base font-semibold text-white">{monthTitle}</h2>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next month"
              className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {view === 'month' && (
            <>
              <div className="grid grid-cols-7 text-center text-xs font-medium text-slate-500 mb-3">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {monthMatrix.map((week, wi) =>
                  week.map((date, di) => {
                    if (!date) {
                      return <div key={`${wi}-${di}`} className="h-11 sm:h-12" />
                    }
                    const dayNum = Number(date.split('-')[2])
                    const isSelected = date === selectedDate
                    const isToday = date === todayISO
                    const dayTasks = assignmentsByDate[date] ?? []

                    return (
                      <button
                        key={date}
                        type="button"
                        onClick={() => setSelectedDate(date)}
                        className="relative h-11 sm:h-12 flex flex-col items-center justify-center rounded-xl hover:bg-blue-500/10 transition-colors group"
                      >
                        <span
                          className={`w-8 h-8 flex items-center justify-center rounded-full text-xs sm:text-sm transition-all ${
                            isSelected
                              ? 'bg-blue-500 text-white font-semibold shadow-[0_0_18px_rgba(59,130,246,0.9)]'
                              : isToday
                                ? 'border border-sky-400/60 text-sky-300 font-semibold'
                                : 'text-slate-300 group-hover:text-white'
                          }`}
                        >
                          {dayNum}
                        </span>
                        {dayTasks.length > 0 && (
                          <div className="flex items-center gap-0.5 mt-0.5">
                            {dayTasks.slice(0, 3).map((t) => (
                              <span
                                key={t.id}
                                className={`w-1 h-1 rounded-full ${
                                  t.status === 'completed' ? 'bg-slate-500' : 'bg-sky-400'
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </button>
                    )
                  }),
                )}
              </div>
            </>
          )}

          {view !== 'month' && (
            <div className="space-y-3 py-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-sky-300">
                  {formatReadableDate(selectedDate)}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="text-xs text-sky-400 hover:text-sky-300"
                >
                  + Add task
                </button>
              </div>
              {selectedDayTasks.length === 0 ? (
                <p className="text-sm text-slate-400 py-8 text-center">
                  No deadlines scheduled for {formatShortDate(selectedDate)}.
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedDayTasks.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => toggleAssignmentComplete(t.id)}
                      className="p-3 rounded-xl bg-blue-500/10 border border-blue-400/20 flex items-center justify-between cursor-pointer hover:border-sky-400/40 transition-colors"
                    >
                      <span
                        className={`text-sm font-medium ${
                          t.status === 'completed' ? 'line-through text-slate-500' : 'text-white'
                        }`}
                      >
                        {t.title}
                      </span>
                      <span className="text-xs text-sky-300">
                        {formatTime12h(t.deadlineTime)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Coming Up + Selected Date Details */}
        <div className="lg:col-span-3 space-y-4">
          <div className="duezy-glass animate-float-c rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-white">Coming Up</h2>
            {comingUp.length === 0 ? (
              <p className="text-xs text-slate-400">No upcoming deadlines.</p>
            ) : (
              <div className="space-y-3">
                {comingUp.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setSelectedDate(item.deadlineDate)}
                    className="pl-3 border-l-2 border-blue-500 hover:border-sky-400 cursor-pointer transition-colors"
                  >
                    <p className="text-xs sm:text-sm font-medium text-slate-100 truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {formatShortDate(item.deadlineDate)}, {formatTime12h(item.deadlineTime)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedDayTasks.length > 0 && view === 'month' && (
            <div className="duezy-glass rounded-2xl p-4 space-y-2.5">
              <p className="text-xs font-semibold text-sky-300">
                {formatShortDate(selectedDate)} ({selectedDayTasks.length})
              </p>
              {selectedDayTasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => toggleAssignmentComplete(t.id)}
                  className="w-full text-left text-xs text-slate-200 hover:text-white flex items-center justify-between gap-2 py-1"
                >
                  <span className={t.status === 'completed' ? 'line-through text-slate-500 truncate' : 'truncate'}>
                    {t.title}
                  </span>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {formatTime12h(t.deadlineTime)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      </motion.div>

      <AssignmentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultDate={selectedDate}
      />
    </>
  )
}
