import { useRef, useState, type FormEvent } from 'react'
import { FileText, Pin, Plus, Save, Trash2, X } from 'lucide-react'
import { useDuezy } from '../context/DuezyContext'
import type { StudyNote } from '../types/duezy'

export default function NotesPage() {
  const { notes, subjects, loading, notesLoadError, createNote, updateNote, deleteNote, requestConfirm, pushToast } = useDuezy()
  const [editing, setEditing] = useState<StudyNote | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)

  const reset = () => { setEditing(null); setTitle(''); setContent(''); setSubjectId(''); setError('') }
  const beginEdit = (note: StudyNote) => { setEditing(note); setTitle(note.title); setContent(note.content); setSubjectId(note.subjectId); setError('') }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    if (!title.trim()) { setError('Enter a title for this note.'); return }
    submitting.current = true
    setSaving(true); setError('')
    try {
      if (editing) await updateNote(editing.id, { title: title.trim(), content, subjectId })
      else await createNote({ title: title.trim(), content, subjectId, tags: [], pinned: false })
      reset()
      pushToast({ title: editing ? 'Note updated' : 'Note saved', description: title.trim(), tone: 'sage' })
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save this note.')
    } finally { submitting.current = false; setSaving(false) }
  }

  async function togglePinned(note: StudyNote) {
    try { await updateNote(note.id, { pinned: !note.pinned }) }
    catch (pinError) { pushToast({ title: 'Could not update note', description: pinError instanceof Error ? pinError.message : 'Please try again.', tone: 'rose' }) }
  }

  async function removeNote(note: StudyNote) {
    requestConfirm({
      title: 'Delete note?',
      message: `“${note.title}” will be removed from your notes.`,
      confirmLabel: 'Delete note',
      destructive: true,
      onConfirm: async () => {
        try { await deleteNote(note.id) }
        catch (deleteError) {
          pushToast({ title: 'Could not delete note', description: deleteError instanceof Error ? deleteError.message : 'Please try again.', tone: 'rose' })
        }
      },
    })
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pt-1">
      <header>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/20 bg-blue-500/15 text-sky-300"><FileText size={19} /></div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Study Notes</h1>
            <p className="mt-1 text-sm text-slate-400">Keep your study notes saved to your Duezy account.</p>
          </div>
        </div>
      </header>

      {notesLoadError && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">Saved notes could not be loaded: {notesLoadError}</p>}

      <form onSubmit={handleSubmit} className="duezy-glass space-y-3 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">{editing ? 'Edit note' : 'New note'}</h2>
          {editing && <button type="button" onClick={reset} aria-label="Cancel editing" className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"><X size={16} /></button>}
        </div>
        <label htmlFor="study-note-title" className="sr-only">Note title</label>
        <input id="study-note-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} placeholder="Note title" className="w-full rounded-xl border border-blue-500/20 bg-[#070D19]/90 px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-sky-400" />
        <label htmlFor="study-note-content" className="sr-only">Note content</label>
        <textarea id="study-note-content" value={content} onChange={(event) => setContent(event.target.value)} rows={4} placeholder="Write a note..." className="w-full resize-y rounded-xl border border-blue-500/20 bg-[#070D19]/90 px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-sky-400" />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <select aria-label="Subject" value={subjectId} onChange={(event) => setSubjectId(event.target.value)} className="rounded-xl border border-blue-500/20 bg-[#070D19] px-3.5 py-2.5 text-sm text-slate-200 outline-none focus:border-sky-400">
            <option value="">No subject</option>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
          </select>
          <button type="submit" disabled={saving || loading} className="inline-flex items-center justify-center gap-2 rounded-full duezy-btn-primary px-4 py-2.5 text-sm font-medium">
            {editing ? <Save size={15} /> : <Plus size={15} />}{saving ? 'Saving…' : editing ? 'Save changes' : 'Save note'}
          </button>
        </div>
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      </form>

      {loading ? <p role="status" className="duezy-glass rounded-2xl p-6 text-center text-sm text-slate-400">Loading saved notes…</p> : notesLoadError ? null : notes.length === 0 ? (
        <div className="duezy-glass rounded-2xl p-6 text-center text-sm text-slate-400">No saved notes yet.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {notes.map((note) => {
            const subject = subjects.find((item) => item.id === note.subjectId)
            return <article key={note.id} className="duezy-glass min-w-0 rounded-2xl p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="break-words font-medium text-white">{note.title}</h2>
                  {subject && <p className="mt-1 text-xs text-sky-300">{subject.name}</p>}
                </div>
                <div className="flex shrink-0 gap-1">
                  <button type="button" onClick={() => void togglePinned(note)} aria-label={note.pinned ? 'Unpin note' : 'Pin note'} className={`rounded-lg p-2 transition hover:bg-white/5 ${note.pinned ? 'text-sky-300' : 'text-slate-500 hover:text-white'}`}><Pin size={15} /></button>
                  <button type="button" onClick={() => beginEdit(note)} className="rounded-lg px-2 py-1.5 text-xs text-slate-300 transition hover:bg-white/5 hover:text-white">Edit</button>
                  <button type="button" onClick={() => void removeNote(note)} aria-label={`Delete ${note.title}`} className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-400/10 hover:text-rose-300"><Trash2 size={15} /></button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-300">{note.content || <span className="text-slate-500">No note content.</span>}</p>
            </article>
          })}
        </div>
      )}
    </div>
  )
}
