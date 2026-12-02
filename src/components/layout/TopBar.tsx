import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Bell, Search } from 'lucide-react'
import duezyEmblem from '../../assets/duezy-emblem.png'
import { useDuezy } from '../../context/DuezyContext'

export function TopBar() {
  const { profile, unreadNotificationCount } = useDuezy()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')

  const showGlobalSearch = location.pathname === '/'

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchTerm.trim()) return
    navigate(`/tasks?q=${encodeURIComponent(searchTerm.trim())}`)
    setSearchTerm('')
  }

  const handleLogoClick = () => {
    if (location.pathname !== '/') {
      navigate('/')
    }
    window.dispatchEvent(new Event('duezy:replay-intro'))
  }

  return (
    <header className="w-full max-w-[1320px] mx-auto px-4 sm:px-8 pt-5 pb-2 flex items-center justify-between gap-4">
      <button
        type="button"
        onClick={handleLogoClick}
        aria-label="Duezy Home — Replay intro"
        className="inline-flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-full pr-2 py-0.5"
      >
        <img
          src={duezyEmblem}
          alt=""
          draggable={false}
          className="w-7 h-7 object-contain mix-blend-screen transition-transform duration-300 group-hover:scale-105"
        />
        <span className="text-lg font-semibold tracking-tight text-white">
          Duezy
        </span>
      </button>

      <div className="flex items-center gap-3">
        {showGlobalSearch && (
          <form onSubmit={handleSearchSubmit} className="hidden sm:block relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search tasks, subjects..."
              className="w-60 lg:w-72 pl-9 pr-4 py-1.5 rounded-full bg-[#0A1120]/75 border border-blue-500/15 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </form>
        )}

        <Link
          to="/notifications"
          aria-label="Notifications"
          className="relative w-9 h-9 rounded-full flex items-center justify-center bg-[#0A1120]/75 border border-blue-500/15 text-slate-300 hover:text-white hover:border-blue-400/40 transition-all"
        >
          <Bell className="w-4 h-4" />
          {unreadNotificationCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]" />
          )}
        </Link>

        <Link
          to="/settings"
          aria-label="Profile & Settings"
          className="w-9 h-9 rounded-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-blue-600 text-white text-xs font-semibold shadow-[0_0_16px_rgba(37,99,235,0.45)] hover:shadow-[0_0_22px_rgba(56,189,248,0.65)] transition-all"
        >
          {profile.avatarInitials || 'A'}
        </Link>
      </div>
    </header>
  )
}
