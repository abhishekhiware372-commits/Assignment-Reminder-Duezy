import { NavLink, useLocation } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Home,
  CheckSquare,
  Calendar,
  BookOpen,
  Clock,
  Settings,
} from 'lucide-react'

const DOCK_ITEMS = [
  { label: 'Dashboard', to: '/', icon: Home },
  { label: 'Assignments', to: '/tasks', icon: CheckSquare },
  { label: 'Calendar', to: '/calendar', icon: Calendar },
  { label: 'Subjects', to: '/subjects', icon: BookOpen },
  { label: 'Focus', to: '/focus', icon: Clock },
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
      className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-[95vw]"
    >
      <div className="duezy-dock flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-full">
        {DOCK_ITEMS.map((item) => {
          const active = isActive(item.to)
          const Icon = item.icon

          return (
            <NavLink
              key={item.to}
              to={item.to}
              className="relative group flex flex-col items-center justify-center px-3 sm:px-4 py-1.5 sm:py-2 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              {active && (
                <motion.span
                  layoutId="duezy-dock-active"
                  transition={
                    prefersReduced
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 380, damping: 30 }
                  }
                  className="absolute inset-0 rounded-full bg-gradient-to-b from-blue-500/30 to-blue-600/20 border border-blue-400/35 shadow-[0_0_24px_rgba(59,130,246,0.4)]"
                />
              )}

              <motion.span
                whileHover={prefersReduced ? undefined : { y: -2 }}
                transition={{ duration: 0.18 }}
                className={`relative z-10 flex flex-col items-center gap-0.5 transition-colors duration-200 ${
                  active
                    ? 'text-white'
                    : 'text-slate-400 group-hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] sm:w-5 sm:h-5 transition-all duration-200 ${
                    active ? 'drop-shadow-[0_0_8px_rgba(96,165,250,0.8)]' : ''
                  }`}
                />
                <span className="text-[10px] sm:text-[11px] font-medium tracking-tight leading-none">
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
