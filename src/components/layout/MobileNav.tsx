import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CalendarDays,
  CheckSquare,
  LayoutDashboard,
  Menu,
  Plus,
  Sparkles,
  X,
} from 'lucide-react'
import { useDuezy } from '../../context/DuezyContext'
import { BubbleButton } from '../bubble/BubbleButton'
import { BubbleIcon } from '../bubble/BubbleIcon'
import { BubbleNavigationItem } from '../bubble/BubbleNavigationItem'
import { NAV_ITEMS } from './Sidebar'

export function MobileNav() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { openQuickAdd, unreadNotificationCount, preferences, profile } = useDuezy()

  const dockItems = [
    { to: '/', label: 'Home', icon: <LayoutDashboard className="w-4 h-4" /> },
    { to: '/tasks', label: 'Tasks', icon: <CheckSquare className="w-4 h-4" /> },
    { to: '/calendar', label: 'Calendar', icon: <CalendarDays className="w-4 h-4" /> },
    { to: '/focus', label: 'Focus', icon: <Sparkles className="w-4 h-4" /> },
  ]

  return (
    <>
      {/* Top Mobile Bar */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-duezy-cream/90 dark:bg-duezy-charcoal/90 backdrop-blur-md border-b border-black/[0.07] dark:border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <BubbleButton
            icon={<Menu className="w-4 h-4" />}
            tone="cream"
            size="sm"
            ariaLabel="Open navigation menu"
            onClick={() => setDrawerOpen(true)}
          />
          <Link to="/" className="flex items-center gap-2">
            <BubbleIcon
              icon={<span className="font-editorial text-sm font-bold">D</span>}
              tone={preferences.accentTone}
              size="xs"
            />
            <span className="font-editorial text-lg font-semibold text-duezy-black dark:text-duezy-cream">
              Duezy
            </span>
          </Link>
        </div>

        <BubbleButton
          icon={<Plus className="w-4 h-4" />}
          tone="apricot"
          size="sm"
          ariaLabel="Quick add assignment"
          onClick={() => openQuickAdd()}
        />
      </div>

      {/* Slide-out Mobile Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative z-10 w-72 max-w-[85vw] h-full bg-duezy-cream-soft dark:bg-duezy-charcoal border-r border-black/10 dark:border-white/10 flex flex-col p-4"
            >
              <div className="flex items-center justify-between pb-4 mb-2 border-b border-black/[0.06] dark:border-white/[0.08]">
                <div className="flex items-center gap-2.5">
                  <BubbleIcon
                    icon={<span className="font-editorial text-base font-bold">D</span>}
                    tone={preferences.accentTone}
                    size="sm"
                  />
                  <div>
                    <div className="font-editorial text-lg font-semibold text-duezy-black dark:text-duezy-cream">
                      Duezy
                    </div>
                    <div className="text-[11px] opacity-60">{profile.displayName}</div>
                  </div>
                </div>
                <BubbleButton
                  icon={<X className="w-4 h-4" />}
                  tone="cream"
                  size="sm"
                  ariaLabel="Close menu"
                  onClick={() => setDrawerOpen(false)}
                />
              </div>

              <nav className="flex-1 overflow-y-auto space-y-1">
                {NAV_ITEMS.map((item) => (
                  <BubbleNavigationItem
                    key={item.to}
                    to={item.to}
                    icon={item.icon}
                    label={item.label}
                    tone={item.tone}
                    badge={item.showUnread ? unreadNotificationCount : undefined}
                    onClick={() => setDrawerOpen(false)}
                  />
                ))}
              </nav>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bottom Mobile Dock */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-duezy-cream-soft/95 dark:bg-duezy-charcoal/95 backdrop-blur-md border-t border-black/[0.08] dark:border-white/[0.08] px-3 py-2 flex items-center justify-around">
        {dockItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-duezy-black dark:text-duezy-cream font-semibold bg-black/[0.06] dark:bg-white/[0.1]'
                  : 'text-duezy-espresso/70 dark:text-duezy-cream/60'
              }`
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  )
}
