import { NavLink, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Home,
  CheckSquare,
  Calendar,
  BookOpen,
  Clock,
  NotebookPen,
  Settings,
} from 'lucide-react'

const DOCK_ITEMS = [
  { label: 'Dashboard', to: '/', icon: Home },
  { label: 'Assignments', to: '/tasks', icon: CheckSquare },
  { label: 'Calendar', to: '/calendar', icon: Calendar },
  { label: 'Subjects', to: '/subjects', icon: BookOpen },
  { label: 'Focus', to: '/focus', icon: Clock },
  { label: 'Notes', to: '/notes', icon: NotebookPen },
  { label: 'Settings', to: '/settings', icon: Settings },
]

interface FloatingDockProps {
  visible?: boolean
}

export function FloatingDock({ visible = true }: FloatingDockProps) {
  const location = useLocation()
  const prefersReduced = useReducedMotion()

  const isActive = (to: string) => {
    if (to === '/') return location.pathname === '/'
    return location.pathname.startsWith(to)
  }

  return (
    <motion.nav
      aria-label="Primary navigation"
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 36 }}
      animate={
        visible
          ? { opacity: 1, y: 0 }
          : prefersReduced
            ? { opacity: 0 }
            : { opacity: 0, y: 36 }
      }
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1], delay: 0.12 }}
      className="fixed inset-x-0 bottom-[max(0.75rem,calc(env(safe-area-inset-bottom,0px)+0.5rem))] sm:bottom-[calc(env(safe-area-inset-bottom,0px)+1.25rem)] z-40 flex justify-center px-2 sm:px-4 pointer-events-none"
    >
      <div className="duezy-dock pointer-events-auto flex w-full sm:w-auto max-w-[calc(100vw-1rem)] items-center justify-between sm:justify-center gap-0.5 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-full">
        {DOCK_ITEMS.map((item) => {
          const active = isActive(item.to)
          const Icon = item.icon

          return (
            <NavLink
              key={item.to}
              to={item.to}
              className="relative group flex-1 sm:flex-initial min-w-0 flex flex-col items-center justify-center px-1 sm:px-4 py-1.5 sm:py-2 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--duezy-accent)]"
            >
              {active && (
                <motion.span
                  layoutId="duezy-dock-active"
                  transition={
                    prefersReduced
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 380, damping: 30 }
                  }
                  className="absolute inset-0 rounded-full bg-[var(--duezy-accent-soft)] border border-[var(--duezy-accent)]/60"
                />
              )}

              <motion.span
                whileHover={prefersReduced ? undefined : { y: -2 }}
                transition={{ duration: 0.18 }}
                className={`relative z-10 flex flex-col items-center gap-0.5 transition-colors duration-200 ${
                  active
                    ? 'text-[var(--duezy-heading)] font-semibold'
                    : 'text-[var(--duezy-muted)] group-hover:text-[var(--duezy-heading)]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] sm:w-5 sm:h-5 transition-all duration-200" />
                <span className="text-[9px] min-[400px]:text-[10px] sm:text-[11px] font-medium tracking-tight leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </motion.span>
            </NavLink>
          )
        })}
      </div>
    </motion.nav>
  )
}
