import React, { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import { BubbleIcon } from './BubbleIcon'
import { PastelTone } from '../../types/duezy'

interface BubbleNavigationItemProps {
  to: string
  icon: React.ReactNode
  label: string
  tone: PastelTone
  collapsed?: boolean
  badge?: number
  onClick?: () => void
}

export function BubbleNavigationItem({
  to,
  icon,
  label,
  tone,
  collapsed = false,
  badge,
  onClick,
}: BubbleNavigationItemProps) {
  const prefersReduced = useReducedMotion()
  const [hovered, setHovered] = useState(false)

  return (
    <NavLink
      to={to}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      title={collapsed ? label : undefined}
      className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-duezy-black dark:focus-visible:ring-duezy-cream rounded-2xl"
    >
      {({ isActive }) => (
        <motion.div
          whileHover={prefersReduced ? undefined : { x: collapsed ? 0 : 3 }}
          whileTap={prefersReduced ? undefined : { scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 450, damping: 28 }}
          className={`relative flex items-center gap-3 px-2.5 py-2 rounded-2xl transition-colors duration-200 ${
            collapsed ? 'justify-center px-2' : ''
          } ${
            isActive
              ? 'bg-duezy-black text-duezy-cream dark:bg-duezy-cream dark:text-duezy-black shadow-card'
              : 'text-duezy-espresso dark:text-duezy-cream/80 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
          }`}
        >
          <motion.div
            animate={
              hovered && !prefersReduced
                ? { scale: 1.07, y: -1 }
                : { scale: 1, y: 0 }
            }
            transition={{ type: 'spring', stiffness: 440, damping: 22 }}
          >
            <BubbleIcon
              icon={icon}
              tone={isActive ? tone : tone}
              size="sm"
              selected={false}
              className={isActive ? 'shadow-md' : 'opacity-90'}
            />
          </motion.div>

          {!collapsed && (
            <span className="flex-1 text-sm font-medium tracking-[-0.01em] truncate">
              {label}
            </span>
          )}

          {!collapsed && badge !== undefined && badge > 0 && (
            <span
              className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold flex items-center justify-center ${
                isActive
                  ? 'bg-duezy-cream text-duezy-black dark:bg-duezy-black dark:text-duezy-cream'
                  : 'bg-duezy-black/10 text-duezy-black dark:bg-white/15 dark:text-duezy-cream'
              }`}
            >
              {badge}
            </span>
          )}

          {collapsed && badge !== undefined && badge > 0 && (
            <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-duezy-rose ring-2 ring-duezy-cream dark:ring-duezy-charcoal" />
          )}
        </motion.div>
      )}
    </NavLink>
  )
}
