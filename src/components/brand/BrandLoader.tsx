import { motion, useReducedMotion } from 'framer-motion'
import { BrandLogo } from './BrandLogo'

interface BrandLoaderProps {
  message?: string
  minHeightClass?: string
}

export function BrandLoader({
  message = 'Preparing your workspace...',
  minHeightClass = 'min-h-screen',
}: BrandLoaderProps) {
  const prefersReduced = Boolean(useReducedMotion())

  return (
    <div className={`flex ${minHeightClass} w-full items-center justify-center bg-[var(--duezy-bg)] px-4`}>
      <motion.div
        initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: prefersReduced ? 0.15 : 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col items-center gap-4 text-center select-none"
      >
        <motion.div
          animate={
            prefersReduced
              ? undefined
              : { scale: [0.985, 1, 0.985], opacity: [0.94, 1, 0.94] }
          }
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
          className="will-change-transform"
        >
          <BrandLogo variant="full" size="sm" />
        </motion.div>

        {/* Subtle continuous GPU shimmer loading bar */}
        <div
          className="relative h-[2px] w-32 overflow-hidden rounded-full bg-[var(--duezy-border)]"
          role="progressbar"
          aria-label="Loading Duezy"
        >
          {prefersReduced ? (
            <div className="h-full w-1/2 rounded-full bg-[var(--duezy-accent-strong)] opacity-70" />
          ) : (
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '220%' }}
              transition={{ duration: 1.35, repeat: Infinity, ease: [0.4, 0, 0.2, 1] }}
              className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[var(--duezy-accent-strong)] to-transparent will-change-transform"
            />
          )}
        </div>

        {message && (
          <p className="text-xs font-medium tracking-wide text-[var(--duezy-muted)]">
            {message}
          </p>
        )}
      </motion.div>
    </div>
  )
}
