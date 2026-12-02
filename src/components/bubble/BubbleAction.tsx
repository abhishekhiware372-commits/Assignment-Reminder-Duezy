import React from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { BubbleIcon } from './BubbleIcon'
import { PastelTone } from '../../types/duezy'

interface BubbleActionProps {
  icon: React.ReactNode
  title: string
  subtitle?: string
  tone?: PastelTone | 'ink' | 'cream'
  onClick: () => void
  className?: string
  rightSlot?: React.ReactNode
}

export function BubbleAction({
  icon,
  title,
  subtitle,
  tone = 'apricot',
  onClick,
  className = '',
  rightSlot,
}: BubbleActionProps) {
  const prefersReduced = useReducedMotion()

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={prefersReduced ? undefined : { y: -2, scale: 1.01 }}
      whileTap={prefersReduced ? undefined : { scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 420, damping: 26 }}
      className={`group w-full flex items-center gap-3.5 p-3.5 rounded-2xl bg-duezy-cream-soft dark:bg-duezy-charcoal-elevated border border-black/[0.06] dark:border-white/[0.08] shadow-card hover:shadow-card-hover text-left transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-duezy-black dark:focus-visible:ring-duezy-cream ${className}`}
    >
      <motion.div
        className="shrink-0"
        whileHover={prefersReduced ? undefined : { scale: 1.08, rotate: -3 }}
        transition={{ type: 'spring', stiffness: 460, damping: 22 }}
      >
        <BubbleIcon icon={icon} tone={tone} size="md" />
      </motion.div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-duezy-black dark:text-duezy-cream truncate">
          {title}
        </div>
        {subtitle && (
          <div className="text-xs text-duezy-espresso/80 dark:text-duezy-cream/65 truncate mt-0.5">
            {subtitle}
          </div>
        )}
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </motion.button>
  )
}
