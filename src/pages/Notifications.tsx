import { useState } from 'react'
import { Bell, CheckCheck, Circle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useDuezy } from '../context/DuezyContext'

export default function NotificationsPage() {
  const { notifications, loading, dataError, unreadNotificationCount, markNotificationRead, markAllNotificationsRead } = useDuezy()
  const [error, setError] = useState('')

  async function markAll() {
    setError('')
    try { await markAllNotificationsRead() }
    catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Unable to update notifications.') }
  }

  async function markRead(id: string) {
    setError('')
    try { await markNotificationRead(id) }
    catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Unable to update this notification.') }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pt-1">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">Notifications</h1>
          <p className="mt-1 text-sm text-slate-400">Your saved Duezy updates and reminders.</p>
        </div>
        {unreadNotificationCount > 0 && <button type="button" onClick={() => void markAll()} className="inline-flex shrink-0 items-center gap-2 rounded-full duezy-btn-secondary px-3 py-2 text-xs font-medium"><CheckCheck size={15} />Mark all read</button>}
      </header>

      {(dataError || error) && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{error || `Some saved data could not be loaded: ${dataError}`}</p>}
      {loading ? <p className="text-sm text-slate-400">Loading notifications…</p> : notifications.length === 0 ? (
        <div className="duezy-glass rounded-2xl p-7 text-center">
          <Bell className="mx-auto h-6 w-6 text-sky-400" />
          <p className="mt-3 text-sm text-slate-300">No notifications yet.</p>
        </div>
      ) : <div className="space-y-3">
        {notifications.map((item) => <article key={item.id} className={`duezy-glass flex items-start gap-3 rounded-2xl p-4 ${item.read ? 'opacity-75' : 'border-blue-400/20'}`}>
          <Circle size={9} className={`mt-1.5 shrink-0 ${item.read ? 'text-slate-600' : 'fill-sky-400 text-sky-400'}`} />
          <div className="min-w-0 flex-1">
            <p className="font-medium text-white">{item.title}</p>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-300">{item.message}</p>
            <time className="mt-2 block text-xs text-slate-500" dateTime={item.timestamp}>{new Date(item.timestamp).toLocaleString()}</time>
            {item.relatedRoute && <Link to={item.relatedRoute} className="mt-2 inline-block text-xs font-medium text-sky-300 hover:text-sky-200">Open related page</Link>}
          </div>
          {!item.read && <button type="button" onClick={() => void markRead(item.id)} className="shrink-0 rounded-full px-2.5 py-1.5 text-xs text-slate-300 transition hover:bg-white/5 hover:text-white">Mark read</button>}
        </article>)}
      </div>}
    </div>
  )
}
