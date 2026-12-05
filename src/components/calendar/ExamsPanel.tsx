import { useRef, useState, type FormEvent } from 'react'
import { CalendarDays, Edit2, Plus, Trash2 } from 'lucide-react'
import { useDuezy } from '../../context/DuezyContext'
import type { Exam } from '../../types/duezy'
import { Modal } from '../ui/Modal'

export function ExamsPanel() {
  const { exams, subjects, loading, dataError, createExam, updateExam, deleteExam, requestConfirm, pushToast } = useDuezy()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Exam | null>(null)
  const [title, setTitle] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [location, setLocation] = useState('')
  const [topics, setTopics] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)

  const close = () => {
    if (submitting.current) return
    setOpen(false)
    setEditing(null)
    setError('')
  }

  const startCreate = () => {
    setEditing(null)
    setTitle('')
    setSubjectId('')
    setDate('')
    setTime('')
    setLocation('')
    setTopics('')
    setError('')
    setOpen(true)
  }

  const startEdit = (exam: Exam) => {
    setEditing(exam)
    setTitle(exam.title)
    setSubjectId(exam.subjectId)
    setDate(exam.date)
    setTime(exam.time)
    setLocation(exam.location)
    setTopics(exam.topics.join(', '))
    setError('')
    setOpen(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    if (!title.trim()) { setError('Enter an exam title.'); return }
    submitting.current = true
    setSaving(true)
    setError('')
    try {
      const values = {
        title: title.trim(), subjectId, date, time, location: location.trim(),
        topics: topics.split(',').map((topic) => topic.trim()).filter(Boolean),
      }
      if (editing) await updateExam(editing.id, values)
      else await createExam(values)
      pushToast({ title: editing ? 'Exam updated' : 'Exam created', description: values.title, tone: 'lavender' })
      setOpen(false)
      setEditing(null)
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : 'Unable to save this exam.'
      console.error('[Duezy] Unable to save exam:', saveError)
      setError(import.meta.env.DEV ? message : 'Unable to save this exam. Please try again.')
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  function confirmDelete(exam: Exam) {
    requestConfirm({
      title: 'Delete exam?',
      message: `“${exam.title}” will be removed from your exam list.`,
      confirmLabel: 'Delete exam',
      destructive: true,
      onConfirm: async () => {
        try {
          await deleteExam(exam.id)
          pushToast({ title: 'Exam deleted', description: exam.title, tone: 'rose' })
        } catch (deleteError) {
          pushToast({ title: 'Could not delete exam', description: deleteError instanceof Error ? deleteError.message : 'Please try again.', tone: 'rose' })
        }
      },
    })
  }

  const orderedExams = [...exams].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))

  return <section className="duezy-glass space-y-4 rounded-2xl p-4 sm:p-5">
    <header className="flex items-center justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-white">Exams</h2>
        <p className="mt-1 text-xs text-slate-400">Saved to your account and linked to your subjects.</p>
      </div>
      <button type="button" onClick={startCreate} className="inline-flex shrink-0 items-center gap-1.5 rounded-full duezy-btn-primary px-3.5 py-2 text-xs font-medium"><Plus size={14} />Add exam</button>
    </header>

    {dataError && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">Some saved data could not be loaded: {dataError}</p>}
    {loading ? <p className="py-5 text-center text-sm text-slate-400">Loading exams…</p> : orderedExams.length === 0 ? (
      <div className="rounded-xl border border-white/5 bg-white/[0.02] px-4 py-8 text-center">
        <CalendarDays className="mx-auto h-5 w-5 text-sky-400" />
        <p className="mt-2 text-sm text-slate-300">No exams scheduled yet.</p>
      </div>
    ) : <div className="divide-y divide-blue-500/10">
      {orderedExams.map((exam) => {
        const subject = subjects.find((item) => item.id === exam.subjectId)
        return <article key={exam.id} className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1">
          <div className="min-w-0">
            <h3 className="break-words text-sm font-medium text-white">{exam.title}</h3>
            <p className="mt-1 text-xs text-sky-300">{[subject?.name, exam.date && new Date(`${exam.date}T00:00:00`).toLocaleDateString(), exam.time].filter(Boolean).join(' · ') || 'Date not set'}</p>
            {exam.location && <p className="mt-1 text-xs text-slate-400">{exam.location}</p>}
            {exam.topics.length > 0 && <p className="mt-1 break-words text-xs text-slate-400">{exam.topics.join(' · ')}</p>}
          </div>
          <div className="flex shrink-0 gap-1">
            <button type="button" onClick={() => startEdit(exam)} aria-label={`Edit ${exam.title}`} className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"><Edit2 size={15} /></button>
            <button type="button" onClick={() => confirmDelete(exam)} aria-label={`Delete ${exam.title}`} className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-400/10 hover:text-rose-300"><Trash2 size={15} /></button>
          </div>
        </article>
      })}
    </div>}

    <Modal open={open} onClose={close} title={editing ? 'Edit Exam' : 'Add Exam'} subtitle="Keep your exam details together with your study plan." maxWidthClass="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{error}</p>}
        <div>
          <label htmlFor="exam-title" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Exam title *</label>
          <input id="exam-title" required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} className="w-full rounded-xl border border-blue-500/20 bg-[#070D19]/90 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400" placeholder="e.g., Biology Midterm" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="exam-subject" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Subject</label>
            <select id="exam-subject" value={subjectId} onChange={(event) => setSubjectId(event.target.value)} className="w-full rounded-xl border border-blue-500/20 bg-[#070D19]/90 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"><option value="">No subject</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select>
          </div>
          <div>
            <label htmlFor="exam-date" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Date</label>
            <input id="exam-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} className="w-full rounded-xl border border-blue-500/20 bg-[#070D19]/90 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400" />
          </div>
          <div>
            <label htmlFor="exam-time" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Time</label>
            <input id="exam-time" type="time" value={time} onChange={(event) => setTime(event.target.value)} className="w-full rounded-xl border border-blue-500/20 bg-[#070D19]/90 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400" />
          </div>
          <div>
            <label htmlFor="exam-location" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Location</label>
            <input id="exam-location" value={location} onChange={(event) => setLocation(event.target.value)} className="w-full rounded-xl border border-blue-500/20 bg-[#070D19]/90 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400" placeholder="Room or online" />
          </div>
        </div>
        <div>
          <label htmlFor="exam-topics" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">Topics (comma separated)</label>
          <input id="exam-topics" value={topics} onChange={(event) => setTopics(event.target.value)} className="w-full rounded-xl border border-blue-500/20 bg-[#070D19]/90 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400" placeholder="Chapter 1, Review questions" />
        </div>
        <div className="flex justify-end gap-2 border-t border-[var(--duezy-border)] pt-4">
          <button type="button" disabled={saving} onClick={close} className="rounded-xl duezy-btn-secondary px-4 py-2.5 text-sm font-medium">Cancel</button>
          <button type="submit" disabled={saving} className="rounded-xl duezy-btn-primary px-5 py-2.5 text-sm font-semibold">{saving ? 'Saving…' : editing ? 'Save exam' : 'Create exam'}</button>
        </div>
      </form>
    </Modal>
  </section>
}
