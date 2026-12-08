import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useDuezy } from '../../context/DuezyContext'
import { AssignmentModal } from '../tasks/AssignmentModal'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { ToastContainer } from '../ui/ToastContainer'
import { AmbientWaveBackground } from '../visuals/AmbientWaveBackground'
import { IntroSequence } from '../visuals/IntroSequence'
import { FloatingDock } from './FloatingDock'
import { TopBar } from './TopBar'
import { BrandLoader } from '../brand/BrandLoader'

const INTRO_STORAGE_KEY = 'duezy_intro_seen_v1'

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { quickAddOpen, quickAddDefaultDate, closeQuickAdd, loading, dataError, preferences } = useDuezy()
  const location = useLocation()
  const prefersReduced = useReducedMotion()

  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (prefersReduced) return false
    try {
      return !sessionStorage.getItem(INTRO_STORAGE_KEY)
    } catch {
      return true
    }
  })
  const [introKey, setIntroKey] = useState(0)
  const [revealed, setRevealed] = useState<boolean>(() => !showIntro)
  const introActiveRef = useRef(showIntro)

  useEffect(() => {
    introActiveRef.current = showIntro
  }, [showIntro])

  useEffect(() => {
    const root = document.documentElement
    const syncVisibility = () => {
      root.dataset.duezyVisibility = document.visibilityState
    }

    syncVisibility()
    document.addEventListener('visibilitychange', syncVisibility)
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility)
      delete root.dataset.duezyVisibility
    }
  }, [])

  useEffect(() => {
    if (!window.matchMedia('(max-width: 639px)').matches) return
    const main = document.querySelector('main')
    if (!main || typeof IntersectionObserver === 'undefined') return

    const floatSelector = '.animate-float-a, .animate-float-b, .animate-float-c, .duezy-dashboard-float'
    const visibilityObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        ;(entry.target as HTMLElement).style.animationPlayState =
          entry.isIntersecting ? 'running' : 'paused'
      })
    }, { rootMargin: '64px 0px', threshold: 0.01 })

    const observeTree = (node: Node) => {
      if (!(node instanceof Element)) return
      if (node.matches(floatSelector)) visibilityObserver.observe(node)
      node.querySelectorAll(floatSelector).forEach((element) => visibilityObserver.observe(element))
    }

    observeTree(main)
    const mutationObserver = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach(observeTree))
    })
    mutationObserver.observe(main, { childList: true, subtree: true })

    return () => {
      mutationObserver.disconnect()
      visibilityObserver.disconnect()
    }
  }, [location.pathname, loading, revealed])

  useEffect(() => {
    const onReplay = () => {
      // Ignore repeated clicks while the intro sequence is already playing
      if (introActiveRef.current) return
      introActiveRef.current = true
      setRevealed(false)
      setIntroKey((k) => k + 1)
      setShowIntro(true)
    }
    window.addEventListener('duezy:replay-intro', onReplay)
    return () => window.removeEventListener('duezy:replay-intro', onReplay)
  }, [])

  const handleRevealDashboard = useCallback(() => {
    setRevealed(true)
  }, [])

  const handleIntroComplete = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_STORAGE_KEY, '1')
    } catch {
      // ignore storage errors
    }
    introActiveRef.current = false
    setShowIntro(false)
    setRevealed(true)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    const themeKey =
      preferences.accentTone === 'sage'
        ? 'sage'
        : preferences.accentTone === 'lavender'
          ? 'lavender'
          : 'panda'
    root.dataset.duezyTheme = themeKey
    root.classList.toggle('dark', preferences.theme === 'dark')
  }, [preferences.accentTone, preferences.theme])

  return (
    <div className={`relative isolate min-h-screen flex flex-col text-[var(--duezy-text)] overflow-x-hidden transition-colors duration-300 ${location.pathname === '/' ? 'duezy-dashboard-shell' : ''}`}>
      <AmbientWaveBackground />

      <AnimatePresence>
        {showIntro && (
          <IntroSequence
            key={introKey}
            onRevealDashboard={handleRevealDashboard}
            onComplete={handleIntroComplete}
          />
        )}
      </AnimatePresence>

      <div className="relative z-30">
        <TopBar />
      </div>

      <main
        className={`duezy-app-main relative z-10 flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 pt-3 pb-28 ${location.pathname === '/' ? 'duezy-dashboard-main' : ''}`}
      >
        {loading ? (
          <BrandLoader minHeightClass="min-h-[60vh]" />
        ) : (
          <motion.div
            key={location.pathname}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.992 }}
            animate={
              revealed
                ? { opacity: 1, scale: 1 }
                : prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.992 }
            }
            transition={{ duration: prefersReduced ? 0.15 : 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            {dataError && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-100"
              >
                <p className="font-semibold">Could not load saved data from Supabase.</p>
                <p className="mt-1 break-words opacity-85">{dataError}</p>
              </div>
            )}
            {children}
          </motion.div>
        )}
      </main>

      <FloatingDock visible={revealed} />

      <AssignmentModal
        open={quickAddOpen}
        onClose={closeQuickAdd}
        defaultDate={quickAddDefaultDate}
      />
      <ConfirmDialog />
      <ToastContainer />
    </div>
  )
}
