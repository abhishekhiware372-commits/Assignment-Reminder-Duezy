import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Atom,
  BookOpen,
  Code2,
  Edit2,
  FlaskConical,
  Monitor,
  Plus,
  Sigma,
  Trash2,
} from 'lucide-react'
import { useDuezy } from '../context/DuezyContext'
import { Assignment } from '../types/duezy'
import { SubjectModal } from '../components/subjects/SubjectModal'

function getSubjectIcon(name: string, code: string) {
  const key = `${name} ${code}`.toLowerCase()
  if (key.includes('data') || key.includes('dsa') || key.includes('algo') || key.includes('cs')) {
    return Code2
  }
  if (key.includes('web') || key.includes('dev') || key.includes('software')) {
    return Monitor
  }
  if (key.includes('chem') || key.includes('bio')) {
    return FlaskConical
  }
  if (key.includes('math') || key.includes('calc') || key.includes('stat')) {
    return Sigma
  }
  if (key.includes('phys')) {
    return Atom
  }
  return BookOpen
}

export default function SubjectsPage() {
  const {
    subjects,
    subjectLoadError,
    assignments,
    deleteSubject,
    toggleAssignmentComplete,
    requestConfirm,
  } = useDuezy()
  const prefersReduced = useReducedMotion()

  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null)

  const assignmentsBySubject = useMemo(() => {
    const map: Record<string, Assignment[]> = {}
    assignments
      .filter((a) => !a.archived)
      .forEach((a) => {
        if (!map[a.subjectId]) map[a.subjectId] = []
        map[a.subjectId].push(a)
      })
    return map
  }, [assignments])

  const openCreate = () => {
    setEditingId(null)
    setModalOpen(true)
  }

  const openEdit = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setEditingId(id)
    setModalOpen(true)
  }

  const handleDelete = (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation()
    requestConfirm({
      title: 'Delete Subject',
      message: `Remove "${name}" from your subjects?`,
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await deleteSubject(id)
        if (selectedSubjectId === id) setSelectedSubjectId(null)
      },
    })
  }

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId) ?? null
  const selectedTasks = selectedSubject ? assignmentsBySubject[selectedSubject.id] ?? [] : []

  return (
    <div className="space-y-6 pt-1">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Subjects
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Track assignments, progress and upcoming work by subject.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full duezy-btn-primary text-sm font-medium active:scale-95 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Subject
        </button>
      </div>

      {/* 3-Column Subject Grid matching reference */}
      {subjects.length === 0 ? (
        <div className="duezy-glass rounded-2xl p-12 text-center">
          {subjectLoadError ? (
            <p className="text-sm text-rose-200 break-words">Could not load subjects: {subjectLoadError}</p>
          ) : (
            <p className="text-sm text-slate-400">
              No subjects yet. Add your first subject to organize assignments.
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((subj, idx) => {
            const subjTasks = assignmentsBySubject[subj.id] ?? []
            const total = subjTasks.length
            const completed = subjTasks.filter((a) => a.status === 'completed').length
            const dueCount = total - completed
            const progress = total > 0 ? Math.round((completed / total) * 100) : 0
            const Icon = getSubjectIcon(subj.name, subj.code)
            const isSelected = selectedSubjectId === subj.id

            return (
              <motion.div
                key={subj.id}
                onClick={() => setSelectedSubjectId(isSelected ? null : subj.id)}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={
                  prefersReduced
                    ? undefined
                    : { y: -3, transition: { duration: 0.2, ease: 'easeOut' } }
                }
                transition={{
                  duration: prefersReduced ? 0.2 : 0.55,
                  delay: prefersReduced ? 0 : Math.min(idx, 8) * 0.065,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`duezy-glass rounded-2xl p-5 cursor-pointer group ${
                  isSelected ? 'ring-1 ring-sky-400/50 border-sky-400/40' : ''
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-500/15 border border-blue-400/20 flex items-center justify-center text-sky-400 shrink-0 shadow-[0_0_16px_rgba(56,189,248,0.12)]">
                    <Icon className="w-5 h-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-semibold text-white truncate">
                          {subj.name}
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {total} assignments &bull; {dueCount} due
                        </p>
                      </div>

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={(e) => openEdit(subj.id, e)}
                          aria-label={`Edit ${subj.name}`}
                          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDelete(subj.id, subj.name, e)}
                          aria-label={`Delete ${subj.name}`}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Animated Progress Bar */}
                    <div className="mt-4 flex items-center gap-3">
                      <div className="flex-1 h-2 rounded-full bg-slate-800/90 overflow-hidden">
                        <motion.div
                          initial={prefersReduced ? { width: `${progress}%` } : { width: 0 }}
                          animate={{ width: `${progress}%` }}
                          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400 shadow-[0_0_10px_rgba(56,189,248,0.5)]"
                        />
                      </div>
                      <span className="text-xs font-medium text-slate-300 tabular-nums w-9 text-right">
                        {progress}%
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Expandable Subject Detail Panel */}
      {selectedSubject && (
        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="duezy-glass rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">
                {selectedSubject.name}
                {selectedSubject.code ? ` (${selectedSubject.code})` : ''}
              </h2>
              {selectedSubject.instructor && (
                <p className="text-xs text-slate-400">{selectedSubject.instructor}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelectedSubjectId(null)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Close
            </button>
          </div>

          {selectedTasks.length === 0 ? (
            <p className="text-xs text-slate-400 py-2">No assignments for this subject yet.</p>
          ) : (
            <div className="divide-y divide-blue-500/10">
              {selectedTasks.map((t) => (
                <div
                  key={t.id}
                  onClick={() => toggleAssignmentComplete(t.id)}
                  className="py-2.5 flex items-center justify-between text-xs sm:text-sm cursor-pointer hover:text-white transition-colors"
                >
                  <span className={t.status === 'completed' ? 'line-through text-slate-500' : 'text-slate-200'}>
                    {t.title}
                  </span>
                  <span className="text-xs text-sky-400">{t.deadlineDate}</span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      <SubjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingSubjectId={editingId}
      />
    </div>
  )
}
