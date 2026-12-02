import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Plus, Sparkles } from 'lucide-react'
import { useDuezy } from '../../context/DuezyContext'
import { BubbleButton } from '../bubble/BubbleButton'

interface PageHeaderProps {
  title: string
  subtitle?: string
  rightSlot?: React.ReactNode
}

export function PageHeader({ title, subtitle, rightSlot }: PageHeaderProps) {
  const { openQuickAdd, unreadNotificationCount, profile } = useDuezy()
  const navigate = useNavigate()

  return (
    <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 mb-6 border-b border-black/[0.06] dark:border-white/[0.08]">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-duezy-black dark:text-duezy-cream">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-duezy-espresso/75 dark:text-duezy-cream/65 mt-1">
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2.5 flex-wrap">
        {rightSlot}
        <BubbleButton
          icon={<Plus className="w-4 h-4" />}
          label="New Task"
          tone="apricot"
          size="sm"
          onClick={() => openQuickAdd()}
          className="hidden sm:inline-flex pr-3 py-1 rounded-full bg-duezy-cream-soft dark:bg-duezy-charcoal-elevated border border-black/[0.06] dark:border-white/[0.08]"
        />
        <BubbleButton
          icon={<Sparkles className="w-4 h-4" />}
          tone="lavender"
          size="sm"
          ariaLabel="Open Focus Studio"
          onClick={() => navigate('/focus')}
        />
        <BubbleButton
          icon={<Bell className="w-4 h-4" />}
          tone="rose"
          size="sm"
          badge={unreadNotificationCount}
          ariaLabel="View notifications"
          onClick={() => navigate('/notifications')}
        />
        <button
          type="button"
          onClick={() => navigate('/settings')}
          title={profile.displayName}
          className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-duezy-cream-soft dark:bg-duezy-charcoal-elevated border border-black/[0.07] dark:border-white/[0.08] hover:shadow-card transition-shadow"
        >
          <span className="w-7 h-7 rounded-full bg-duezy-black text-duezy-cream dark:bg-duezy-cream dark:text-duezy-black text-[11px] font-bold flex items-center justify-center">
            {profile.avatarInitials}
          </span>
          <span className="text-xs font-medium text-duezy-black dark:text-duezy-cream">
            {profile.displayName.split(' ')[0]}
          </span>
        </button>
      </div>
    </header>
  )
}
