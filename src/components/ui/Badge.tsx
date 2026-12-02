import React from 'react'
import { PASTEL_TOKENS } from '../../constants/theme'
import { PastelTone } from '../../types/duezy'

interface BadgeProps {
  children: React.ReactNode
  tone?: PastelTone | 'neutral'
  className?: string
}

export function Badge({ children, tone = 'neutral', className = '' }: BadgeProps) {
  if (tone === 'neutral') {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-black/[0.06] text-duezy-espresso dark:bg-white/10 dark:text-duezy-cream/85 ${className}`}
      >
        {children}
      </span>
    )
  }

  const t = PASTEL_TOKENS[tone]
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${t.softBg} ${t.border} ${t.text} ${className}`}
    >
      {children}
    </span>
  )
}
