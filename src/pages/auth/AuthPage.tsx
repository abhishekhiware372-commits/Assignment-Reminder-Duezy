import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { BrandLogo } from '../../components/brand/BrandLogo'

interface AuthPageProps {
  title: string
  description: string
  children: ReactNode
  footer: ReactNode
}

export default function AuthPage({
  title,
  description,
  children,
  footer,
}: AuthPageProps) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <main className="relative min-h-screen overflow-hidden bg-[var(--duezy-bg)] text-[var(--duezy-text)] flex items-center justify-center px-4 py-10 transition-colors duration-300">
      {/* Subtle themed ambient washes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-40 -left-32 h-96 w-96 rounded-full blur-[120px] opacity-55 dark:opacity-80"
          style={{ backgroundColor: 'var(--duezy-accent-soft)' }}
        />
        <div
          className="absolute -bottom-40 -right-32 h-96 w-96 rounded-full blur-[120px] opacity-45 dark:opacity-70"
          style={{ backgroundColor: 'var(--duezy-accent-soft)' }}
        />
      </div>

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="mb-7 flex flex-col items-center text-center">
          <BrandLogo variant="horizontal" size="lg" className="mb-3" />

          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--duezy-accent-strong)]">
            Your personal study workspace
          </p>
        </div>

        <div className="rounded-3xl border border-[var(--duezy-border)] bg-[var(--duezy-surface)] p-6 shadow-[0_20px_60px_-24px_var(--duezy-shadow)] backdrop-blur-2xl sm:p-9">
          <div className="mb-7">
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--duezy-heading)]">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-6 text-[var(--duezy-muted)]">
              {description}
            </p>
          </div>

          {children}

          <div className="mt-7 border-t border-[var(--duezy-border)] pt-6 text-center text-sm text-[var(--duezy-muted)]">
            {footer}
          </div>
        </div>

        <p className="mt-7 text-center text-xs text-[var(--duezy-muted)]">
          Plan better. Focus deeper. Get things done.
        </p>
      </motion.div>
    </main>
  )
}
