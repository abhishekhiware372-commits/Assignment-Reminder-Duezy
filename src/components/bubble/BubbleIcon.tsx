import React from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { PASTEL_TOKENS } from '../../constants/theme'
import { PastelTone } from '../../types/duezy'

export type BubbleSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

interface BubbleIconProps {
  icon: React.ReactNode
  tone?: PastelTone | 'ink' | 'cream'
  size?: BubbleSize
  selected?: boolean
  className?: string
  animateIconOnHover?: boolean
}

const SIZE_MAP: Record<BubbleSize, string> = {
  xs: 'w-7 h-7 rounded-[38%]',
  sm: 'w-9 h-9 rounded-[40%]',
  md: 'w-11 h-11 rounded-[42%]',
  lg: 'w-14 h-14 rounded-[43%]',
  xl: 'w-16 h-16 rounded-[44%]',
}

export function BubbleIcon({
  icon,
  tone = 'mauve',
  size = 'md',
  selected = false,
  className = '',
  animateIconOnHover = false,
}: BubbleIconProps) {
  const prefersReduced = useReducedMotion()

  const surfaceStyle: React.CSSProperties =
    tone === 'ink'
      ? {
          background: 'linear-gradient(145deg, #2A2625 0%, #171717 65%, #0E0D0D 100%)',
          boxShadow: selected
            ? '0 10px 22px -6px rgba(23, 23, 23, 0.45), inset 0 1px 1px rgba(255,255,255,0.22)'
            : '0 4px 12px -2px rgba(23, 23, 23, 0.28), inset 0 1px 1px rgba(255,255,255,0.16)',
        }
      : tone === 'cream'
        ? {
            background: 'linear-gradient(145deg, #FFFFFF 0%, #F6EFE6 68%, #EADFD1 100%)',
            boxShadow: selected
              ? '0 10px 24px -6px rgba(65, 58, 57, 0.2), inset 0 1px 2px rgba(255,255,255,0.9)'
              : '0 4px 12px -3px rgba(65, 58, 57, 0.12), inset 0 1px 2px rgba(255,255,255,0.85)',
          }
        : {
            background: PASTEL_TOKENS[tone].gradient,
            boxShadow: selected
              ? `0 10px 24px -5px ${PASTEL_TOKENS[tone].glow}, inset 0 1.5px 2px rgba(255,255,255,0.8)`
              : '0 5px 14px -3px rgba(23, 23, 23, 0.11), inset 0 1.5px 1.5px rgba(255,255,255,0.72)',
          }

  const iconColorClass = tone === 'ink' ? 'text-duezy-cream' : 'text-duezy-black'

  return (
    <div
      style={surfaceStyle}
      className={`relative inline-flex items-center justify-center shrink-0 select-none overflow-hidden border border-black/[0.06] dark:border-white/[0.12] transition-shadow duration-200 ${SIZE_MAP[size]} ${
        selected ? 'ring-2 ring-duezy-black/80 dark:ring-duezy-cream/70 ring-offset-2 ring-offset-duezy-cream dark:ring-offset-duezy-charcoal' : ''
      } ${className}`}
    >
      {/* Subtle organic top-left highlight reflection */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-[18%] -left-[15%] w-[68%] h-[58%] rounded-full bg-white/35 blur-[2px] rotate-[-18deg]"
      />
      {/* Gentle bottom-right rim depth */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_-2px_5px_rgba(23,23,23,0.08)]"
      />
      <motion.span
        className={`relative z-10 inline-flex items-center justify-center ${iconColorClass}`}
        whileHover={animateIconOnHover && !prefersReduced ? { scale: 1.08, rotate: -4 } : undefined}
        transition={{ type: 'spring', stiffness: 420, damping: 22 }}
      >
        {icon}
      </motion.span>
    </div>
  )
}
