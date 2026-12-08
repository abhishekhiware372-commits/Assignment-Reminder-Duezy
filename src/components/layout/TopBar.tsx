import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Bell, Loader2, LogOut, Search, Settings, User } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useDuezy } from '../../context/DuezyContext'
import { BrandLogo } from '../brand/BrandLogo'
import { Modal } from '../ui/Modal'

export function TopBar() {
  const { signOut } = useAuth()
  const { profile, unreadNotificationCount } = useDuezy()
  const location = useLocation()
  const navigate = useNavigate()
  const prefersReduced = Boolean(useReducedMotion())

  const [searchTerm, setSearchTerm] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutModalOpen, setLogoutModalOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const menuContainerRef = useRef<HTMLDivElement>(null)

  const showGlobalSearch = location.pathname === '/'

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!menuOpen) return

    const onPointerDown = (event: MouseEvent) => {
      if (!menuContainerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [menuOpen])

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

  const openLogoutConfirm = () => {
    setMenuOpen(false)
    setLogoutError('')
    setLogoutModalOpen(true)
  }

  const closeLogoutConfirm = () => {
    if (signingOut) return
    setLogoutModalOpen(false)
    setLogoutError('')
  }

  const handleConfirmLogout = async () => {
    if (signingOut) return
    setSigningOut(true)
    setLogoutError('')
    try {
      await signOut()
      setLogoutModalOpen(false)
      navigate('/signin', { replace: true })
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Unable to log out right now. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <>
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

          {/* Profile / Avatar Dropdown */}
          <div ref={menuContainerRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Open profile menu"
              className="w-9 h-9 rounded-full flex items-center justify-center bg-[#242424] text-[#F5F2EC] dark:bg-[#DCE3EB] dark:text-[#101722] text-xs font-semibold border border-[#DEDAD2] dark:border-[#263242] shadow-[0_0_16px_rgba(59,130,246,0.18)] hover:shadow-[0_0_22px_rgba(56,189,248,0.38)] hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 transition-all cursor-pointer"
            >
              {profile.avatarInitials || profile.displayName?.slice(0, 1).toUpperCase() || 'A'}
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  role="menu"
                  aria-label="Profile options"
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: prefersReduced ? 0.12 : 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute right-0 mt-2.5 w-60 max-w-[calc(100vw-2rem)] rounded-2xl duezy-glass shadow-[0_20px_48px_-12px_rgba(0,0,0,0.45),0_0_24px_-8px_rgba(59,130,246,0.22)] p-1.5 z-50 origin-top-right"
                >
                  <div className="px-3 py-2.5 border-b border-[var(--duezy-border)] mb-1">
                    <p className="text-xs font-semibold text-[var(--duezy-heading)] truncate">
                      {profile.displayName}
                    </p>
                    {profile.email && (
                      <p className="text-[11px] text-[var(--duezy-muted)] truncate mt-0.5">
                        {profile.email}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false)
                      navigate('/settings')
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--duezy-text)] hover:bg-[var(--duezy-hover,var(--duezy-surface-soft))] transition-colors text-left"
                  >
                    <User className="w-3.5 h-3.5 text-[var(--duezy-muted)]" />
                    <span>My Profile</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false)
                      navigate('/settings')
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--duezy-text)] hover:bg-[var(--duezy-hover,var(--duezy-surface-soft))] transition-colors text-left"
                  >
                    <Settings className="w-3.5 h-3.5 text-[var(--duezy-muted)]" />
                    <span>Account Settings</span>
                  </button>

                  <div className="my-1 border-t border-[var(--duezy-border)]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={openLogoutConfirm}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 transition-colors text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Logout</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      <Modal
        open={logoutModalOpen}
        onClose={closeLogoutConfirm}
        title="Log out"
        subtitle="You can sign back in anytime with your Duezy credentials."
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--duezy-text)]">
            Are you sure you want to log out?
          </p>

          {logoutError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200"
            >
              {logoutError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--duezy-border)]">
            <button
              type="button"
              onClick={closeLogoutConfirm}
              disabled={signingOut}
              className="px-4 py-2 rounded-xl text-xs font-medium duezy-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleConfirmLogout()}
              disabled={signingOut}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold duezy-btn-primary"
            >
              {signingOut ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Logging out…
                </>
              ) : (
                <>
                  <LogOut className="w-3.5 h-3.5" />
                  Logout
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </>
  )
}
