import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Bell, Search } from 'lucide-react'
import { useDuezy } from '../../context/DuezyContext'
import { BrandLogo } from '../brand/BrandLogo'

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
        className="inline-flex items-center group focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--duezy-accent)] rounded-2xl pr-2 py-0.5 transition-transform duration-300 hover:scale-[1.02]"
      >
        <BrandLogo variant="horizontal" size="sm" />
      </button>

      <div className="flex items-center gap-3">
        {showGlobalSearch && (
          <form onSubmit={handleSearchSubmit} className="hidden sm:block relative">
            <Search className="w-4 h-4 text-[var(--duezy-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search tasks, subjects..."
              className="w-60 lg:w-72 pl-9 pr-4 py-1.5 rounded-full bg-[var(--duezy-surface)] border border-[var(--duezy-border)] text-xs sm:text-sm text-[var(--duezy-text)] placeholder:text-[var(--duezy-muted)] focus:outline-none focus:border-[var(--duezy-accent-strong)] focus:ring-2 focus:ring-[var(--duezy-accent-soft)] transition-all"
            />
          </form>
        )}

        <Link
          to="/notifications"
          aria-label="Notifications"
          className="relative w-9 h-9 rounded-full flex items-center justify-center bg-[var(--duezy-surface)] border border-[var(--duezy-border)] text-[var(--duezy-muted)] hover:text-[var(--duezy-heading)] hover:border-[var(--duezy-accent)] transition-all"
        >
          <Bell className="w-4 h-4" />
          {unreadNotificationCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--duezy-accent-strong)]" />
          )}
        </Link>

        <Link
          to="/settings"
          aria-label="Profile & Settings"
          className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--duezy-heading)] text-[var(--duezy-bg)] text-xs font-semibold border border-[var(--duezy-border)] shadow-sm hover:opacity-90 transition-all"
        >
          {profile.avatarInitials || 'A'}
        </Link>
      </div>
    </header>
  )
}
