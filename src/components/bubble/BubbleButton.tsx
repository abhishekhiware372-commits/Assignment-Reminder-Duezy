import React, { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { BubbleIcon, BubbleSize } from './BubbleIcon'
import { PastelTone } from '../../types/duezy'

interface Ripple {
  id: number
  x: number
  y: number
}

interface BubbleButtonProps {
  icon: React.ReactNode
  label?: string
  tone?: PastelTone | 'ink' | 'cream'
  size?: BubbleSize
  selected?: boolean
  disabled?: boolean
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
  className?: string
  ariaLabel?: string
  type?: 'button' | 'submit' | 'reset'
  badge?: number | string
}

export function BubbleButton({
  icon,
  label,
  tone = 'mauve',
  size = 'md',
  selected = false,
  disabled = false,
  onClick,
  className = '',
  ariaLabel,
  type = 'button',
  badge,
}: BubbleButtonProps) {
  const prefersReduced = useReducedMotion()
  const [ripples, setRipples] = useState<Ripple[]>([])
  const [pressed, setPressed] = useState(false)

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return
    if (!prefersReduced) {
      const rect = e.currentTarget.getBoundingClientRect()
      const x = e.clientX ? e.clientX - rect.left : rect.width / 2
      const y = e.clientY ? e.clientY - rect.top : rect.height / 2
      const id = Date.now() + Math.random()
      setRipples((prev) => [...prev.slice(-2), { id, x, y }])
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id))
      }, 520)
    }
    onClick?.(e)
  }

  return (
    <motion.button
      type={type}
      disabled={disabled}
      aria-label={ariaLabel ?? label}
      aria-pressed={selected}
      onClick={handleClick}
      onPointerDown={() => !disabled && setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      whileHover={
        disabled || prefersReduced
          ? undefined
          : { y: -2, scale: 1.04 }
      }
      whileTap={
        disabled || prefersReduced
          ? undefined
          : { scale: 0.93, y: 1 }
      }
      transition={{ type: 'spring', stiffness: 460, damping: 24, mass: 0.7 }}
      className={`group relative inline-flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-duezy-black dark:focus-visible:ring-duezy-cream rounded-2xl disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      <div className="relative">
        <BubbleIcon
          icon={
            <motion.span
              className="inline-flex items-center justify-center"
              animate={
                pressed && !prefersReduced
                  ? { scale: 0.88, rotate: -6 }
                  : { scale: 1, rotate: 0 }
              }
              transition={{ type: 'spring', stiffness: 520, damping: 20 }}
            >
              {icon}
            </motion.span>
          }
          tone={tone}
          size={size}
          selected={selected}
        />

        {/* Interaction-point ripple */}
        {ripples.map((ripple) => (
          <motion.span
            key={ripple.id}
            initial={{ scale: 0, opacity: 0.45 }}
            animate={{ scale: 2.3, opacity: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            style={{ left: ripple.x, top: ripple.y }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/70 dark:bg-white/30"
          />
        ))}

        {badge !== undefined && Number(badge) > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-duezy-black text-duezy-cream dark:bg-duezy-cream dark:text-duezy-black text-[10px] font-semibold flex items-center justify-center shadow-sm">
            {badge}
          </span>
        )}
      </div>

      {label && (
        <span className="text-sm font-medium text-duezy-black dark:text-duezy-cream group-hover:opacity-85 transition-opacity">
          {label}
        </span>
      )}
    </motion.button>
  )
}
