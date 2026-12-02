import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Settings,
  Sparkles,
} from 'lucide-react'
import { useDuezy } from '../../context/DuezyContext'
import { PastelTone } from '../../types/duezy'
import { BubbleNavigationItem } from '../bubble/BubbleNavigationItem'
import { BubbleIcon } from '../bubble/BubbleIcon'
import { Link } from 'react-router-dom'

export interface NavEntry {
  to: string
  label: string
  tone: PastelTone
  icon: React.ReactNode
  showUnread?: boolean
}

export const NAV_ITEMS: NavEntry[] = [
  { to: '/', label: 'Dashboard', tone: 'apricot', icon: <LayoutDashboard className="w-4 h-4" /> },
  { to: '/tasks', label: 'My Tasks', tone: 'mauve', icon: <CheckSquare className="w-4 h-4" /> },
  { to: '/calendar', label: 'Calendar', tone: 'sage', icon: <CalendarDays className="w-4 h-4" /> },
  { to: '/subjects', label: 'Subjects', tone: 'lavender', icon: <BookOpen className="w-4 h-4" /> },
  { to: '/focus', label: 'Focus Studio', tone: 'lavender', icon: <Sparkles className="w-4 h-4" /> },
  { to: '/notes', label: 'Notes', tone: 'apricot', icon: <FileText className="w-4 h-4" /> },
  { to: '/analytics', label: 'Analytics', tone: 'sage', icon: <BarChart3 className="w-4 h-4" /> },
  { to: '/notifications', label: 'Notifications', tone: 'rose', icon: <Bell className="w-4 h-4" />, showUnread: true },
  { to: '/settings', label: 'Settings', tone: 'mauve', icon: <Settings className="w-4 h-4" /> },
]

export function Sidebar() {
  const { preferences, updatePreferences, unreadNotificationCount, profile } = useDuezy()
  const collapsed = preferences.sidebarCollapsed

  return (
    <aside
      className={`hidden lg:flex flex-col shrink-0 h-screen sticky top-0 border-r border-black/[0.07] dark:border-white/[0.08] bg-duezy-cream-soft/90 dark:bg-duezy-charcoal transition-all duration-300 ${
        collapsed ? 'w-[86px]' : 'w-[264px]'
      }`}
    >
      {/* Brand + Collapse Toggle */}
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-4 py-5`}>
        <Link to="/" className="flex items-center gap-3 focus:outline-none">
          <BubbleIcon
            icon={<span className="font-editorial text-lg font-bold leading-none">D</span>}
            tone={preferences.accentTone}
            size="md"
          />
          {!collapsed && (
            <div>
              <div className="font-editorial text-xl font-semibold tracking-tight text-duezy-black dark:text-duezy-cream leading-none">
                Duezy
              </div>
              <div className="text-[11px] text-duezy-espresso/65 dark:text-duezy-cream/55 mt-0.5">
                Calm Academic Studio
              </div>
            </div>
          )}
        </Link>

        {!collapsed && (
          <button
            type="button"
            onClick={() => updatePreferences({ sidebarCollapsed: true })}
            aria-label="Collapse sidebar"
            className="p-1.5 rounded-xl text-duezy-espresso/65 hover:text-duezy-black hover:bg-black/5 dark:text-duezy-cream/60 dark:hover:text-duezy-cream dark:hover:bg-white/10 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {collapsed && (
        <div className="flex justify-center pb-2">
          <button
            type="button"
            onClick={() => updatePreferences({ sidebarCollapsed: false })}
            aria-label="Expand sidebar"
            className="p-1.5 rounded-xl text-duezy-espresso/65 hover:text-duezy-black hover:bg-black/5 dark:text-duezy-cream/60 dark:hover:text-duezy-cream dark:hover:bg-white/10 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        {NAV_ITEMS.map((item) => (
          <BubbleNavigationItem
            key={item.to}
            to={item.to}
            icon={item.icon}
            label={item.label}
            tone={item.tone}
            collapsed={collapsed}
            badge={item.showUnread ? unreadNotificationCount : undefined}
          />
        ))}
      </nav>

      {/* Profile Footer */}
      <div className="p-3 border-t border-black/[0.06] dark:border-white/[0.08]">
        <Link
          to="/settings"
          className={`flex items-center gap-3 p-2 rounded-2xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <div className="w-9 h-9 rounded-[40%] bg-duezy-black text-duezy-cream dark:bg-duezy-cream dark:text-duezy-black text-xs font-bold flex items-center justify-center shrink-0">
            {profile.avatarInitials}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-duezy-black dark:text-duezy-cream truncate">
                {profile.displayName}
              </div>
              <div className="text-[11px] text-duezy-espresso/65 dark:text-duezy-cream/55 truncate">
                {profile.semester}
              </div>
            </div>
          )}
        </Link>
      </div>
    </aside>
  )
}
