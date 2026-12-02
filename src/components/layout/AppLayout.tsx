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
import duezyLogo from '../../assets/duezy-logo.jpg'

const INTRO_STORAGE_KEY = 'duezy_intro_seen_v1'

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { quickAddOpen, quickAddDefaultDate, closeQuickAdd, loading } = useDuezy()
  const location = useLocation()
  const prefersReduced = useReducedMotion()

  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem(INTRO_STORAGE_KEY)
    } catch {
      return true
    }
  })
  const [introKey, setIntroKey] = useState(0)
  const [revealed, setRevealed] = useState<boolean>(() => !showIntro)
  const [revealCount, setRevealCount] = useState(0)
  const introActiveRef = useRef(showIntro)

  useEffect(() => {
    introActiveRef.current = showIntro
  }, [showIntro])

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

  const handleIntroComplete = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_STORAGE_KEY, '1')
    } catch {
      // ignore storage errors
    }
    introActiveRef.current = false
    setShowIntro(false)
    setRevealed(true)
    setRevealCount((c) => c + 1)
  }, [])

  return (
    <div className="relative isolate min-h-screen flex flex-col text-slate-100 overflow-x-hidden">
      <AmbientWaveBackground />

      <AnimatePresence>
        {showIntro && <IntroSequence key={introKey} onComplete={handleIntroComplete} />}
      </AnimatePresence>

      <div className="relative z-10">
        <TopBar />
      </div>

      <main className="relative z-10 flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 pt-3 pb-28">
        {loading ? (
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="flex flex-col items-center gap-3">
              <img
                src={duezyLogo}
                alt="Duezy"
                draggable={false}
                className="w-24 sm:w-28 h-auto object-contain mix-blend-screen animate-pulse"
              />
              <p className="text-sm text-slate-400">Preparing your workspace...</p>
            </div>
          </div>
        ) : (
          <motion.div
            key={`${location.pathname}-${revealCount}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: revealed ? 1 : 0 }}
            transition={{ duration: prefersReduced ? 0.15 : 0.24, ease: 'easeOut' }}
          >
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
