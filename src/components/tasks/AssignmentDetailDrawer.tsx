import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Archive,
  Calendar,
  Check,
  Clock,
  Edit3,
  Flame,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { PASTEL_TOKENS, PRIORITY_META, STATUS_META } from '../../constants/theme'
import { useDuezy } from '../../context/DuezyContext'
import { Assignment } from '../../types/duezy'
import { formatReadableDate, formatTime12h, isOverdueDate } from '../../utils/date'
import { BubbleButton } from '../bubble/BubbleButton'
import { Badge } from '../ui/Badge'

interface AssignmentDetailDrawerProps {
  assignment: Assignment | null
  onClose: () => void
  onEdit: (assignment: Assignment) => void
}

export function AssignmentDetailDrawer({
  assignment,
  onClose,
  onEdit,
}: AssignmentDetailDrawerProps) {
  const {
    getSubjectById,
    toggleAssignmentComplete,
    toggleArchiveAssignment,
    deleteAssignment,
    addSubtask,
    toggleSubtask,
    updateSubtaskTitle,
    deleteSubtask,
    updateAssignment,
    requestConfirm,
  } = useDuezy()
  const navigate = useNavigate()
  const prefersReduced = useReducedMotion()

  const [newSubtask, setNewSubtask] = useState('')
  const [editingSubId, setEditingSubId] = useState<string | null>(null)
  const [editingSubText, setEditingSubText] = useState('')

  if (!assignment) return null

  const subject = getSubjectById(assignment.subjectId)
  const completedCount = assignment.subtasks.filter((s) => s.completed).length
  const totalSubs = assignment.subtasks.length
  const progress = totalSubs > 0 ? Math.round((completedCount / totalSubs) * 100) : assignment.status === 'completed' ? 100 : 0
  const overdue = isOverdueDate(assignment.deadlineDate, assignment.status)

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newSubtask.trim()) return
    await addSubtask(assignment.id, newSubtask)
    setNewSubtask('')
  }

  return (
    <AnimatePresence>
      {assignment && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-duezy-black/35 dark:bg-black/60 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={prefersReduced ? { opacity: 0 } : { x: '100%' }}
            animate={prefersReduced ? { opacity: 1 } : { x: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { x: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 32 }}
            className="relative z-10 w-full max-w-lg h-full bg-duezy-cream-soft dark:bg-duezy-charcoal-elevated border-l border-black/[0.08] dark:border-white/[0.1] shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-6 py-5 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center gap-2 min-w-0">
                {subject && (
                  <Badge tone={subject.color}>
                    {subject.code} · {subject.name}
                  </Badge>
                )}
                {overdue && <Badge tone="rose">Overdue</Badge>}
              </div>
              <div className="flex items-center gap-2">
                <BubbleButton
                  icon={<Edit3 className="w-4 h-4" />}
                  tone="apricot"
                  size="sm"
                  ariaLabel="Edit assignment"
                  onClick={() => onEdit(assignment)}
                />
                <BubbleButton
                  icon={<X className="w-4 h-4" />}
                  tone="cream"
                  size="sm"
                  ariaLabel="Close details"
                  onClick={onClose}
                />
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <h2
                  className={`font-editorial text-2xl font-semibold text-duezy-black dark:text-duezy-cream ${
                    assignment.status === 'completed' ? 'line-through opacity-60' : ''
                  }`}
                >
                  {assignment.title}
                </h2>
                {assignment.description && (
                  <p className="text-sm text-duezy-espresso/85 dark:text-duezy-cream/75 mt-2 leading-relaxed">
                    {assignment.description}
                  </p>
                )}
              </div>

              {/* Meta pills */}
              <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/[0.05] dark:border-white/[0.06]">
                <div className="flex items-center gap-2.5 text-xs">
                  <Calendar className="w-4 h-4 text-duezy-espresso/70 dark:text-duezy-cream/65" />
                  <div>
                    <div className="text-[10px] uppercase tracking-wider opacity-60">Deadline</div>
                    <div className="font-semibold text-duezy-black dark:text-duezy-cream">
                      {formatReadableDate(assignment.deadlineDate)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 text-xs">
                  <Clock className="w-4 h-4 text-duezy-espresso/70 dark:text-duezy-cream/65" />
                  <div>
                    <div className="text-[10px] uppercase tracking-wider opacity-60">Time</div>
                    <div className="font-semibold text-duezy-black dark:text-duezy-cream">
                      {formatTime12h(assignment.deadlineTime)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <Flame className="w-4 h-4 text-duezy-espresso/70 dark:text-duezy-cream/65" />
                  <Badge tone={PRIORITY_META[assignment.priority].tone}>
                    {PRIORITY_META[assignment.priority].label} Priority
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <Badge tone={STATUS_META[assignment.status].tone}>
                    {STATUS_META[assignment.status].label}
                  </Badge>
                </div>
              </div>

              {/* Subtasks */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-duezy-espresso/75 dark:text-duezy-cream/65">
                    Subtasks ({completedCount}/{totalSubs})
                  </h3>
                  <span className="text-xs font-semibold text-duezy-black dark:text-duezy-cream">
                    {progress}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-black/[0.07] dark:bg-white/10 overflow-hidden mb-3">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${progress}%`,
                      backgroundColor: subject ? PASTEL_TOKENS[subject.color].hex : '#B8C9B2',
                    }}
                  />
                </div>

                <div className="space-y-2 mb-3">
                  {assignment.subtasks.map((sub) => (
                    <div
                      key={sub.id}
                      className="group flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/70 dark:bg-duezy-charcoal border border-black/[0.06] dark:border-white/[0.07]"
                    >
                      <button
                        type="button"
                        onClick={() => toggleSubtask(assignment.id, sub.id)}
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                          sub.completed
                            ? 'bg-duezy-black border-duezy-black text-duezy-cream dark:bg-duezy-cream dark:border-duezy-cream dark:text-duezy-black'
                            : 'border-black/25 dark:border-white/25 hover:border-black/50'
                        }`}
                        aria-label={`Toggle ${sub.title}`}
                      >
                        {sub.completed && <Check className="w-3 h-3" />}
                      </button>

                      {editingSubId === sub.id ? (
                        <input
                          type="text"
                          autoFocus
                          value={editingSubText}
                          onChange={(e) => setEditingSubText(e.target.value)}
                          onBlur={async () => {
                            await updateSubtaskTitle(assignment.id, sub.id, editingSubText)
                            setEditingSubId(null)
                          }}
                          onKeyDown={async (e) => {
                            if (e.key === 'Enter') {
                              await updateSubtaskTitle(assignment.id, sub.id, editingSubText)
                              setEditingSubId(null)
                            }
                          }}
                          className="flex-1 bg-transparent text-sm focus:outline-none"
                        />
                      ) : (
                        <span
                          onDoubleClick={() => {
                            setEditingSubId(sub.id)
                            setEditingSubText(sub.title)
                          }}
                          className={`flex-1 text-sm cursor-pointer ${
                            sub.completed ? 'line-through opacity-55' : ''
                          }`}
                        >
                          {sub.title}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setEditingSubId(sub.id)
                          setEditingSubText(sub.title)
                        }}
                        className="opacity-0 group-hover:opacity-70 hover:!opacity-100 p-1"
                        aria-label="Edit subtask"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSubtask(assignment.id, sub.id)}
                        className="opacity-0 group-hover:opacity-70 hover:!opacity-100 p-1 text-rose-600 dark:text-duezy-rose"
                        aria-label="Delete subtask"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddSubtask} className="flex gap-2">
                  <input
                    type="text"
                    value={newSubtask}
                    onChange={(e) => setNewSubtask(e.target.value)}
                    placeholder="Add a smaller step..."
                    className="flex-1 px-3.5 py-2 rounded-xl bg-white/80 dark:bg-duezy-charcoal border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-duezy-black/25"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-duezy-black text-duezy-cream dark:bg-duezy-cream dark:text-duezy-black text-sm font-medium inline-flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </form>
              </div>

              {/* Notes */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-duezy-espresso/75 dark:text-duezy-cream/65 mb-2">
                  Notes
                </h3>
                <textarea
                  rows={3}
                  value={assignment.notes}
                  onChange={(e) => updateAssignment(assignment.id, { notes: e.target.value })}
                  placeholder="Jot down references, submission links, or reminders..."
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/75 dark:bg-duezy-charcoal border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-duezy-black/25"
                />
              </div>

              {assignment.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {assignment.tags.map((tag) => (
                    <Badge key={tag}>{tag}</Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Footer actions */}
            <div className="px-6 py-4 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-duezy-cream/70 dark:bg-duezy-charcoal">
              <div className="flex items-center gap-2">
                <BubbleButton
                  icon={<Sparkles className="w-4 h-4" />}
                  label="Focus on this"
                  tone="lavender"
                  size="sm"
                  onClick={() => {
                    onClose()
                    navigate(`/focus?assignmentId=${assignment.id}`)
                  }}
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleArchiveAssignment(assignment.id)}
                  className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-duezy-espresso dark:text-duezy-cream/75"
                  title={assignment.archived ? 'Unarchive' : 'Archive'}
                >
                  <Archive className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    requestConfirm({
                      title: 'Delete assignment?',
                      message: `Are you sure you want to permanently remove "${assignment.title}"?`,
                      confirmLabel: 'Delete',
                      destructive: true,
                      onConfirm: async () => {
                        await deleteAssignment(assignment.id)
                        onClose()
                      },
                    })
                  }
                  className="p-2 rounded-xl hover:bg-duezy-rose/30 text-duezy-espresso dark:text-duezy-cream/75"
                  title="Delete assignment"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleAssignmentComplete(assignment.id)}
                  className="px-4 py-2 rounded-xl bg-duezy-black text-duezy-cream dark:bg-duezy-cream dark:text-duezy-black text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  {assignment.status === 'completed' ? 'Reopen Task' : 'Mark Complete'}
                </button>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}
