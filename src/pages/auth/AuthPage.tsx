
import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import duezyLogo from '../../assets/duezy-logo.jpg'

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
    <main className="relative min-h-screen overflow-hidden bg-[#070B16] text-white flex items-center justify-center px-4 py-10">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-32 h-96 w-96 rounded-full bg-blue-600/20 blur-[120px]" />
        <div className="absolute -bottom-40 -right-32 h-96 w-96 rounded-full bg-purple-600/20 blur-[120px]" />
        <div className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/10 blur-[110px]" />
      </div>

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="mb-8 flex flex-col items-center text-center">
          <img
            src={duezyLogo}
            alt="Duezy"
            draggable={false}
            className="mb-3 h-16 w-auto object-contain mix-blend-screen"
          />

          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-300">
            Your personal study workspace
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/[0.055] p-6 shadow-[0_20px_100px_rgba(0,0,0,0.4)] backdrop-blur-2xl sm:p-9">
          <div className="mb-7">
            <h1 className="text-3xl font-semibold tracking-tight">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              {description}
            </p>
          </div>

          {children}

          <div className="mt-7 border-t border-white/10 pt-6 text-center text-sm text-slate-400">
            {footer}
          </div>
        </div>

        <p className="mt-7 text-center text-xs text-slate-500">
          Plan better. Focus deeper. Get things done.
        </p>
      </motion.div>
    </main>
  )
}
