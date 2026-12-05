import React, { useEffect, useRef, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useDuezy } from '../../context/DuezyContext'
import { Assignment, AssignmentStatus, Priority, Subtask } from '../../types/duezy'
import { addDaysISO } from '../../utils/date'
import { Modal } from '../ui/Modal'

interface AssignmentModalProps {
  open: boolean
  onClose: () => void
  editingAssignment?: Assignment | null
  defaultDate?: string | null
  defaultSubjectId?: string | null
}

export function AssignmentModal({
  open,
  onClose,
  editingAssignment = null,
  defaultDate = null,
  defaultSubjectId = null,
}: AssignmentModalProps) {
  const { subjects, createAssignment, updateAssignment, pushToast } = useDuezy()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [deadlineDate, setDeadlineDate] = useState('')
  const [deadlineTime, setDeadlineTime] = useState('23:59')
  const [priority, setPriority] = useState<Priority>('medium')
  const [status, setStatus] = useState<AssignmentStatus>('not_started')
  const [tagsText, setTagsText] = useState('')
  const [notes, setNotes] = useState('')
  const [subtasks, setSubtasks] = useState<Subtask[]>([])
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submissionInProgress = useRef(false)

  useEffect(() => {
    if (!open) return
    setError('')
    if (editingAssignment) {
      setTitle(editingAssignment.title)
      setDescription(editingAssignment.description)
      setSubjectId(editingAssignment.subjectId)
      setDeadlineDate(editingAssignment.deadlineDate)
      setDeadlineTime(editingAssignment.deadlineTime)
      setPriority(editingAssignment.priority)
      setStatus(editingAssignment.status)
      setTagsText(editingAssignment.tags.join(', '))
      setNotes(editingAssignment.notes)
      setSubtasks(editingAssignment.subtasks)
    } else {
      setTitle('')
      setDescription('')
      setSubjectId(defaultSubjectId ?? subjects[0]?.id ?? '')
      setDeadlineDate(defaultDate ?? addDaysISO(new Date(), 1))
      setDeadlineTime('23:59')
      setPriority('medium')
      setStatus('not_started')
      setTagsText('')
      setNotes('')
      setSubtasks([])
    }
    setNewSubtaskTitle('')
  }, [open, editingAssignment, defaultDate, defaultSubjectId, subjects])

  const handleAddLocalSubtask = () => {
    if (!newSubtaskTitle.trim()) return
    setSubtasks((prev) => [
      ...prev,
      { id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, title: newSubtaskTitle.trim(), completed: false },
    ])
    setNewSubtaskTitle('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submissionInProgress.current) return
    if (!title.trim()) {
      setError('Please enter an assignment title.')
      return
    }
    if (!subjectId) {
      setError('Please select a subject.')
      return
    }
    if (!deadlineDate) {
      setError('Please choose a deadline date.')
      return
    }

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    submissionInProgress.current = true
    setIsSubmitting(true)
    setError('')

    try {
      if (editingAssignment) {
        await updateAssignment(editingAssignment.id, {
          title: title.trim(),
          description: description.trim(),
          subjectId,
          deadlineDate,
          deadlineTime,
          priority,
          status,
          tags,
          subtasks,
          notes: notes.trim(),
          completedAt: status === 'completed' ? editingAssignment.completedAt ?? new Date().toISOString().slice(0, 10) : undefined,
        })
        pushToast({ title: 'Assignment updated', description: title.trim(), tone: 'lavender' })
      } else {
        await createAssignment({
          title: title.trim(),
          description: description.trim(),
          subjectId,
          deadlineDate,
          deadlineTime,
          priority,
          status,
          tags,
          subtasks,
          notes: notes.trim(),
          archived: false,
          completedAt: status === 'completed' ? new Date().toISOString().slice(0, 10) : undefined,
        })
      }
      onClose()
    } catch (submissionError) {
      console.error('[Duezy] Assignment save failed:', submissionError)

      const actualMessage =
        submissionError instanceof Error
          ? submissionError.message
          : typeof submissionError === 'object' &&
              submissionError !== null &&
              'message' in submissionError &&
              typeof submissionError.message === 'string'
            ? submissionError.message
            : null

      setError(
        import.meta.env.DEV && actualMessage
          ? actualMessage
          : 'Unable to save the assignment. Please try again.',
      )
    } finally {
      submissionInProgress.current = false
      setIsSubmitting(false)
    }
  }

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-duezy-charcoal border border-black/10 dark:border-white/10 text-sm text-duezy-black dark:text-duezy-cream placeholder:text-duezy-espresso/45 dark:placeholder:text-duezy-cream/35 focus:outline-none focus:ring-2 focus:ring-duezy-black/30 dark:focus:ring-duezy-cream/30'

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!isSubmitting) onClose()
      }}
      title={editingAssignment ? 'Edit Assignment' : 'New Assignment'}
      subtitle={
        editingAssignment
          ? 'Refine details, subtasks, and schedule.'
          : 'Capture your next academic milestone cleanly.'
      }
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="px-3.5 py-2.5 rounded-xl bg-duezy-rose/30 border border-duezy-rose text-xs font-medium text-duezy-black dark:text-duezy-cream">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-duezy-espresso/70 dark:text-duezy-cream/60 mb-1.5">
            Title *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Literature Review Draft 1"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-duezy-espresso/70 dark:text-duezy-cream/60 mb-1.5">
              Subject *
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className={inputClass}
            >
              {subjects.map((subj) => (
                <option key={subj.id} value={subj.id}>
                  {subj.code} — {subj.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-duezy-espresso/70 dark:text-duezy-cream/60 mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className={inputClass}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-duezy-espresso/70 dark:text-duezy-cream/60 mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AssignmentStatus)}
                className={inputClass}
              >
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-duezy-espresso/70 dark:text-duezy-cream/60 mb-1.5">
              Deadline Date *
            </label>
            <input
              type="date"
              value={deadlineDate}
              onChange={(e) => setDeadlineDate(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-duezy-espresso/70 dark:text-duezy-cream/60 mb-1.5">
              Deadline Time
            </label>
            <input
              type="time"
              value={deadlineTime}
              onChange={(e) => setDeadlineTime(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-duezy-espresso/70 dark:text-duezy-cream/60 mb-1.5">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Essay, Lab, Group"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-duezy-espresso/70 dark:text-duezy-cream/60 mb-1.5">
            Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief scope, rubric details, or deliverables..."
            className={inputClass}
          />
        </div>

        {/* Subtasks Builder */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-duezy-espresso/70 dark:text-duezy-cream/60 mb-1.5">
            Subtasks ({subtasks.length})
          </label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={newSubtaskTitle}
              onChange={(e) => setNewSubtaskTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleAddLocalSubtask()
                }
              }}
              placeholder="Break down a step and press Add..."
              className={inputClass}
            />
            <button
              type="button"
              onClick={handleAddLocalSubtask}
              className="px-3.5 py-2 rounded-xl bg-duezy-black/10 dark:bg-white/10 hover:bg-duezy-black/15 text-sm font-medium text-duezy-black dark:text-duezy-cream inline-flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>

          {subtasks.length > 0 && (
            <ul className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {subtasks.map((sub) => (
                <li
                  key={sub.id}
                  className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] text-xs"
                >
                  <label className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sub.completed}
                      onChange={() =>
                        setSubtasks((prev) =>
                          prev.map((s) =>
                            s.id === sub.id ? { ...s, completed: !s.completed } : s,
                          ),
                        )
                      }
                      className="rounded accent-duezy-black"
                    />
                    <span
                      className={`truncate ${
                        sub.completed ? 'line-through opacity-55' : ''
                      }`}
                    >
                      {sub.title}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setSubtasks((prev) => prev.filter((s) => s.id !== sub.id))
                    }
                    className="p-1 text-duezy-espresso/60 hover:text-duezy-black dark:text-duezy-cream/50 dark:hover:text-duezy-cream"
                    aria-label="Remove subtask"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-duezy-espresso/70 dark:text-duezy-cream/60 mb-1.5">
            Quick Notes
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Links, reminders, office hours notes..."
            className={inputClass}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--duezy-border)]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2.5 rounded-xl text-sm font-medium duezy-btn-secondary"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold duezy-btn-primary"
          >
            {isSubmitting
              ? editingAssignment
                ? 'Saving...'
                : 'Creating...'
              : editingAssignment
                ? 'Save Changes'
                : 'Create Assignment'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
