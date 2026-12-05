import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Calendar as CalendarIcon,
  Check,
  Edit2,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useDuezy } from '../context/DuezyContext'
import { Assignment } from '../types/duezy'
import { AssignmentModal } from '../components/tasks/AssignmentModal'
import { AssignmentsEntrance } from '../components/tasks/AssignmentsEntrance'
import { formatShortDate, formatTime12h, isOverdueDate, isTodayDate, toISODate } from '../utils/date'

type FilterTab = 'all' | 'today' | 'upcoming' | 'overdue' | 'completed'

export default function TasksPage() {
  const {
    assignments,
    assignmentLoadError,
    subjects,
    deleteAssignment,
    toggleAssignmentComplete,
    requestConfirm,
  } = useDuezy()
  const prefersReduced = useReducedMotion()
  const [searchParams] = useSearchParams()

  // Play the falling-books entrance once when navigating to Assignments
  const [showEntrance, setShowEntrance] = useState<boolean>(() => !prefersReduced)
  const [pageRevealed, setPageRevealed] = useState<boolean>(() => Boolean(prefersReduced))
  const [revealDone, setRevealDone] = useState<boolean>(() => Boolean(prefersReduced))

  const handleEntranceComplete = useCallback(() => {
    setShowEntrance(false)
    setPageRevealed(true)
  }, [])

  // Prevent temporary vertical scrollbar while the page starts at y = 100vh
  useEffect(() => {
    if (revealDone || prefersReduced) return
    const prevOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = prevOverflow
    }
  }, [revealDone, prefersReduced])

  const [tab, setTab] = useState<FilterTab>('all')
  const [search, setSearch] = useState(searchParams.get('q') ?? '')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Assignment | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)

  useEffect(() => {
    const q = searchParams.get('q')
    if (q !== null) setSearch(q)
  }, [searchParams])

  const todayISO = toISODate(new Date())

  const counts = useMemo(() => {
    const active = assignments.filter((a) => !a.archived)
    return {
      all: active.length,
      today: active.filter((a) => a.status !== 'completed' && isTodayDate(a.deadlineDate, todayISO)).length,
      upcoming: active.filter((a) => a.status !== 'completed' && a.deadlineDate > todayISO).length,
      overdue: active.filter((a) => isOverdueDate(a.deadlineDate, a.status, todayISO)).length,
      completed: active.filter((a) => a.status === 'completed').length,
    }
  }, [assignments, todayISO])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return assignments
      .filter((a) => !a.archived)
      .filter((a) => {
        if (tab === 'today') return a.status !== 'completed' && isTodayDate(a.deadlineDate, todayISO)
        if (tab === 'upcoming') return a.status !== 'completed' && a.deadlineDate > todayISO
        if (tab === 'overdue') return isOverdueDate(a.deadlineDate, a.status, todayISO)
        if (tab === 'completed') return a.status === 'completed'
        return true
      })
      .filter((a) => {
        if (!term) return true
        const subj = subjects.find((s) => s.id === a.subjectId)
        return (
          a.title.toLowerCase().includes(term) ||
          a.description.toLowerCase().includes(term) ||
          (subj?.name.toLowerCase().includes(term) ?? false) ||
          (subj?.code.toLowerCase().includes(term) ?? false)
        )
      })
      .sort((a, b) => a.deadlineDate.localeCompare(b.deadlineDate))
  }, [assignments, subjects, search, tab, todayISO])

  const openCreate = () => {
    setEditing(null)
    setModalOpen(true)
  }

  const openEdit = (a: Assignment) => {
    setEditing(a)
    setModalOpen(true)
    setOpenMenuId(null)
  }

  const handleDelete = (a: Assignment) => {
    setOpenMenuId(null)
    requestConfirm({
      title: 'Delete Assignment',
      message: `Are you sure you want to remove "${a.title}"?`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => deleteAssignment(a.id),
    })
  }

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'today', label: 'Due Today', count: counts.today },
    { id: 'upcoming', label: 'Upcoming', count: counts.upcoming },
    { id: 'overdue', label: 'Overdue', count: counts.overdue },
    { id: 'completed', label: 'Completed', count: counts.completed },
  ]

  return (
    <>
      {showEntrance && !prefersReduced && (
        <AssignmentsEntrance onComplete={handleEntranceComplete} />
      )}

      {/* Full-screen bottom-to-top page reveal wrapper */}
      <motion.div
        initial={prefersReduced ? { opacity: 0 } : { y: '100vh', opacity: 0.2 }}
        animate={
          pageRevealed
            ? { y: 0, opacity: 1 }
            : prefersReduced
              ? { opacity: 1 }
              : { y: '100vh', opacity: 0.2 }
        }
        transition={{
          duration: prefersReduced ? 0.28 : 1.1,
          ease: [0.25, 0.82, 0.32, 1],
        }}
        onAnimationComplete={() => {
          if (pageRevealed) setRevealDone(true)
        }}
        style={{
          willChange: revealDone ? 'auto' : 'transform, opacity',
        }}
        className={`space-y-6 pt-1 ${pageRevealed ? 'pointer-events-auto' : 'pointer-events-none'}`}
      >
        {/* Header Row */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0.4, y: 18 }}
          animate={pageRevealed ? { opacity: 1, y: 0 } : { opacity: 0.4, y: 18 }}
          transition={{ duration: 0.65, delay: prefersReduced ? 0 : 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              My Assignments
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              All your tasks, deadlines and progress in one place.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search assignments..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full sm:w-64 pl-9 pr-4 py-2 rounded-full bg-[#0A1120]/80 border border-blue-500/15 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/20 transition-all"
              />
            </div>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full duezy-btn-primary text-sm font-medium active:scale-95"
            >
              <Plus className="w-4 h-4" />
              Add Assignment
            </button>
          </div>
        </motion.div>

        {/* Filter Tabs */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0.3, y: 22 }}
          animate={pageRevealed ? { opacity: 1, y: 0 } : { opacity: 0.3, y: 22 }}
          transition={{ duration: 0.65, delay: prefersReduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-wrap items-center gap-2"
        >
          {tabs.map((t) => {
            const active = tab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  active
                    ? 'text-[var(--duezy-btn-selected-text)] font-semibold'
                    : 'duezy-btn-secondary'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="assignments-tab-pill"
                    transition={prefersReduced ? { duration: 0 } : { type: 'spring', stiffness: 400, damping: 30 }}
                    className="absolute inset-0 rounded-full duezy-btn-selected border"
                  />
                )}
                <span className="relative z-10">
                  {t.label} ({t.count})
                </span>
              </button>
            )
          })}
        </motion.div>

        {/* Assignments Glass List */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0.25, y: 28 }}
          animate={pageRevealed ? { opacity: 1, y: 0 } : { opacity: 0.25, y: 28 }}
          transition={{ duration: 0.72, delay: prefersReduced ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="duezy-glass animate-float-a rounded-2xl p-2 sm:p-3"
        >
        {filtered.length === 0 ? (
          <div className="py-14 text-center">
            {assignmentLoadError ? (
              <p className="text-sm text-rose-200 break-words">Could not load assignments: {assignmentLoadError}</p>
            ) : (
              <p className="text-sm text-slate-400">No assignments match this view.</p>
            )}
          </div>
        ) : (
          <div className="divide-y divide-blue-500/10">
            <AnimatePresence initial={false}>
              {filtered.map((a) => {
                const subj = subjects.find((s) => s.id === a.subjectId)
                const isDone = a.status === 'completed'
                const isDueToday = isTodayDate(a.deadlineDate, todayISO)
                const isOverdue = isOverdueDate(a.deadlineDate, a.status, todayISO)
                const dueLabel = isDueToday
                  ? `Today, ${formatTime12h(a.deadlineTime)}`
                  : `${formatShortDate(a.deadlineDate)}, ${formatTime12h(a.deadlineTime)}`
                const isHigh = a.priority === 'high' || a.priority === 'urgent'

                return (
                  <motion.div
                    key={a.id}
                    layout={!prefersReduced}
                    initial={prefersReduced ? undefined : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.22 }}
                    className="relative flex items-center justify-between gap-3 px-3 sm:px-4 py-3.5 rounded-xl hover:bg-blue-500/[0.05] transition-colors group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => toggleAssignmentComplete(a.id)}
                        aria-label={isDone ? 'Mark as incomplete' : 'Mark as complete'}
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-all ${
                          isDone
                            ? 'bg-blue-600 border-blue-500 text-white shadow-[0_0_12px_rgba(37,99,235,0.6)]'
                            : 'border-slate-500 hover:border-sky-400 bg-transparent'
                        }`}
                      >
                        {isDone && <Check className="w-3.5 h-3.5" />}
                      </button>

                      <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
                        <span
                          className={`text-sm font-medium truncate transition-colors ${
                            isDone ? 'line-through text-slate-500' : 'text-slate-100'
                          }`}
                        >
                          {a.title}
                        </span>
                        {subj && (
                          <span className="inline-flex self-start sm:self-auto px-2.5 py-0.5 rounded-md bg-blue-500/15 border border-blue-400/20 text-[11px] font-medium text-sky-300 shrink-0">
                            {subj.code || subj.name}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-5 shrink-0">
                      <span
                        className={`hidden md:inline-flex items-center gap-1.5 text-xs ${
                          isOverdue ? 'text-rose-400' : 'text-slate-400'
                        }`}
                      >
                        <CalendarIcon className="w-3.5 h-3.5 opacity-70" />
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
                        {a.priority.charAt(0).toUpperCase() + a.priority.slice(1)}
                      </span>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setOpenMenuId(openMenuId === a.id ? null : a.id)}
                          aria-label="Assignment actions"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {openMenuId === a.id && (
                          <div className="absolute right-0 mt-1 w-36 rounded-xl duezy-glass py-1.5 z-20 shadow-2xl">
                            <button
                              type="button"
                              onClick={() => openEdit(a)}
                              className="w-full px-3 py-1.5 text-left text-xs text-slate-200 hover:bg-blue-500/15 flex items-center gap-2"
                            >
                              <Edit2 className="w-3.5 h-3.5 text-sky-400" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(a)}
                              className="w-full px-3 py-1.5 text-left text-xs text-rose-400 hover:bg-rose-500/15 flex items-center gap-2"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        )}
      </motion.div>

        <AssignmentModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          editingAssignment={editing}
        />
      </motion.div>
    </>
  )
}
