import React from 'react'
import { BubbleIcon } from '../bubble/BubbleIcon'
import { PastelTone } from '../../types/duezy'

interface EmptyStateProps {
  icon: React.ReactNode
  title: string
  description: string
  tone?: PastelTone
  action?: React.ReactNode
}

export function EmptyState({
  icon,
  title,
  description,
  tone = 'lavender',
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-3xl border border-dashed border-black/15 dark:border-white/15 bg-duezy-cream-soft/60 dark:bg-duezy-charcoal-elevated/50">
      <BubbleIcon icon={icon} tone={tone} size="lg" className="mb-4" />
      <h3 className="font-editorial text-lg font-semibold text-duezy-black dark:text-duezy-cream">
        {title}
      </h3>
      <p className="text-sm text-duezy-espresso/75 dark:text-duezy-cream/65 max-w-sm mt-1">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
