import { memo, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, Pause, Play, RotateCcw, Sparkles } from 'lucide-react'
import breakOrbImg from '../../assets/break-orb.jpg'
import { usePersistentCountdown } from '../../hooks/usePersistentCountdown'

const BREAK_PRESETS = [5, 10, 15, 20] as const

const BREAK_SUGGESTIONS = [
  'Stretch a little',
  'Rest your eyes',
  'Take a short walk',
  'Drink some water',
  'Do absolutely nothing',
] as const

function readBreakPreferences(userId: string) {
  try {
    const stored = localStorage.getItem(`duezy-break-preferences-v2-${userId}`)
    if (!stored) return { selectedMinutes: 10, completed: false }
    const parsed = JSON.parse(stored) as { selectedMinutes?: unknown; completed?: unknown }
    return {
      selectedMinutes: typeof parsed.selectedMinutes === 'number' && [5, 10, 15, 20].includes(parsed.selectedMinutes)
        ? parsed.selectedMinutes
        : 10,
      completed: parsed.completed === true,
    }
  } catch {
    return { selectedMinutes: 10, completed: false }
  }
}

function formatBreakTime(seconds: number) {
  const m = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0')
  const s = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0')
  return `${m}:${s}`
}

interface BreakOrbProps {
  size: number
  running: boolean
  completed: boolean
  prefersReduced: boolean
}

/**
 * Living energy sphere powered by the Break Studio orb asset.
 * Uses subtle breathing scale, shifting ambient glow, and a soft
 * counter-drifting screen-blended shimmer layer while keeping the center readable.
 */
const BreakOrb = memo(function BreakOrb({ size, running, completed, prefersReduced }: BreakOrbProps) {
  const active = running && !completed
  const useMobileAnimation = typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches
  const orbDiameter = Math.round(size * 0.9)

  return (
    <div
      className="relative flex items-center justify-center pointer-events-none select-none"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* Soft breathing ambient outer aura */}
      <motion.div
        className="duezy-break-orb-glow absolute inset-[6%] rounded-full blur-2xl"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(139,92,246,0.14) 46%, rgba(30,64,175,0.16) 68%, rgba(3,6,13,0) 85%)',
        }}
        animate={
          prefersReduced
            ? { opacity: completed ? 0.45 : active ? 0.82 : 0.55, scale: 1 }
            : completed
            ? { opacity: 0.45, scale: 0.95 }
            : active
              ? { opacity: [0.68, 0.92, 0.68], scale: [0.98, 1.07, 0.98] }
              : { opacity: [0.48, 0.66, 0.48], scale: [0.98, 1.03, 0.98] }
        }
        transition={
          prefersReduced
            ? { duration: 0 }
            : completed
            ? { duration: 1.4, ease: [0.22, 1, 0.36, 1] }
            : { duration: active ? 7 : 10, repeat: Infinity, ease: 'easeInOut' }
        }
      />

      {/* Feathered circular sphere frame — keeps exact dark liquid-glass interior while blending smoothly into ivory or dark backgrounds */}
      <div
        className="relative rounded-full overflow-hidden flex items-center justify-center bg-[#050914]"
        style={{
          width: orbDiameter,
          height: orbDiameter,
          maskImage:
            'radial-gradient(circle, rgba(0,0,0,1) 56%, rgba(0,0,0,0.82) 69%, rgba(0,0,0,0) 86%)',
          WebkitMaskImage:
            'radial-gradient(circle, rgba(0,0,0,1) 56%, rgba(0,0,0,0.82) 69%, rgba(0,0,0,0) 86%)',
        }}
      >
        {/* Base orb asset layer */}
        <motion.img
          src={breakOrbImg}
          alt=""
          draggable={false}
          className="w-full h-full object-cover mix-blend-screen"
          animate={
            prefersReduced
              ? { scale: 1.31, y: 0, opacity: completed ? 0.66 : active ? 0.92 : 0.84 }
              : completed
              ? {
                  scale: 1.29,
                  y: 0,
                  opacity: 0.66,
                }
              : active
                ? {
                    scale: [1.31, 1.355, 1.31],
                    y: [0, -3, 0],
                    opacity: [0.92, 1, 0.92],
                    ...(!useMobileAnimation ? { filter: ['brightness(1.02) saturate(1.05)', 'brightness(1.13) saturate(1.14)', 'brightness(1.02) saturate(1.05)'] } : {}),
                  }
                : {
                    scale: [1.31, 1.335, 1.31],
                    y: [0, -2, 0],
                    opacity: [0.84, 0.92, 0.84],
                    ...(!useMobileAnimation ? { filter: ['brightness(0.92) saturate(1.0)', 'brightness(1.0) saturate(1.05)', 'brightness(0.92) saturate(1.0)'] } : {}),
                  }
          }
          transition={
            prefersReduced
              ? { duration: 0 }
              : completed
              ? { duration: 1.4, ease: [0.22, 1, 0.36, 1] }
              : { duration: active ? 7 : 10, repeat: Infinity, ease: 'easeInOut' }
          }
          style={{ filter: completed ? 'brightness(0.84) saturate(0.95)' : active ? 'brightness(1.08) saturate(1.1)' : 'brightness(0.96) saturate(1.02)' }}
        />

        {/* Subtle layered fluid shimmer using the same asset */}
        <motion.img
          src={breakOrbImg}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover mix-blend-screen pointer-events-none"
          animate={
            prefersReduced
              ? { scale: 1.34, rotate: 0, opacity: completed ? 0.12 : active ? 0.27 : 0.19 }
              : completed
              ? { scale: 1.32, rotate: 0, opacity: 0.12 }
              : active
                ? {
                    scale: [1.34, 1.38, 1.34],
                    rotate: [-7, 7, -7],
                    opacity: [0.22, 0.32, 0.22],
                  }
                : {
                    scale: [1.33, 1.35, 1.33],
                    rotate: [-4, 4, -4],
                    opacity: [0.16, 0.22, 0.16],
                  }
          }
          transition={
            prefersReduced
              ? { duration: 0 }
              : completed
              ? { duration: 1.4, ease: [0.22, 1, 0.36, 1] }
              : { duration: active ? 16 : 22, repeat: Infinity, ease: 'easeInOut' }
          }
        />

        {/* Soft center cushion so timer digits stay crisp and readable */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(3,6,13,0.46) 0%, rgba(3,6,13,0.22) 38%, rgba(3,6,13,0) 64%)',
          }}
        />
      </div>
    </div>
  )
})

interface BreakStudioProps {
  onReturnToFocus: () => void
  userId: string
}

export function BreakStudio({ onReturnToFocus, userId }: BreakStudioProps) {
  const prefersReduced = useReducedMotion()
  const [selectedMinutes, setSelectedMinutes] = useState<number>(() => readBreakPreferences(userId).selectedMinutes)
  const [completed, setCompleted] = useState<boolean>(() => readBreakPreferences(userId).completed)
  const countdown = usePersistentCountdown(`duezy-break-timer-v2-${userId}`, selectedMinutes * 60, () => {
    setCompleted(true)
  })
  const remaining = countdown.remainingSeconds
  const running = countdown.running
  const orbWrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      localStorage.setItem(`duezy-break-preferences-v2-${userId}`, JSON.stringify({ selectedMinutes, completed }))
    } catch {
      // Timer state remains available in memory when browser storage is unavailable.
    }
  }, [selectedMinutes, completed, userId])

  const [orbSize, setOrbSize] = useState<number>(() => {
    if (typeof window === 'undefined') return 308
    const vw = window.innerWidth
    const vh = window.innerHeight
    if (vw >= 1024) return Math.round(Math.max(264, Math.min(324, vh * 0.40)))
    return Math.round(Math.max(210, Math.min(286, vw - 56, vh * 0.34)))
  })

  useEffect(() => {
    const updateSize = () => {
      const vw = window.innerWidth
      const vh = window.innerHeight
      const colW = orbWrapRef.current?.clientWidth ?? 0
      if (vw >= 1024) {
        const byW = colW > 0 ? colW - 16 : 324
        setOrbSize(Math.round(Math.max(264, Math.min(324, byW, vh * 0.40))))
      } else {
        const byW = colW > 0 ? colW - 24 : vw - 56
        setOrbSize(Math.round(Math.max(210, Math.min(286, byW, vh * 0.34))))
      }
    }

    updateSize()
    const ro =
      typeof ResizeObserver !== 'undefined' && orbWrapRef.current
        ? new ResizeObserver(updateSize)
        : null
    if (ro && orbWrapRef.current) ro.observe(orbWrapRef.current)
    window.addEventListener('resize', updateSize)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', updateSize)
    }
  }, [])

  const selectDuration = (mins: number) => {
    setCompleted(false)
    setSelectedMinutes(mins)
    countdown.reset(mins * 60)
  }

  const handleReset = () => {
    setCompleted(false)
    countdown.reset(selectedMinutes * 60)
  }

  const handleToggle = () => {
    if (completed) {
      setCompleted(false)
      countdown.reset(selectedMinutes * 60, true)
      return
    }
    countdown.toggle()
  }

  const isCompact = orbSize < 252

  return (
    <motion.div
      ref={orbWrapRef}
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-2xl mx-auto flex flex-col items-center text-center px-2 pt-1 pb-6 sm:pb-4"
    >
      {/* Quiet Heading */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#242424] dark:text-white">
          Take a moment.
        </h1>
        <p className="text-xs sm:text-sm text-[#77736E] dark:text-slate-400">
          You don&apos;t have to do anything right now.
        </p>
      </div>

      {/* Central breathing liquid-glass orb with REST timer centered inside */}
      <div
        className="relative flex items-center justify-center shrink-0 mt-2 sm:mt-3"
        style={{ width: orbSize, height: orbSize }}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          {!prefersReduced ? (
            <BreakOrb size={orbSize} running={running} completed={completed} prefersReduced={Boolean(prefersReduced)} />
          ) : (
            <div
              className={`rounded-full overflow-hidden bg-[#050914] transition-opacity duration-700 ${
                completed ? 'opacity-65' : 'opacity-90'
              }`}
              style={{
                width: Math.round(orbSize * 0.9),
                height: Math.round(orbSize * 0.9),
                maskImage:
                  'radial-gradient(circle, rgba(0,0,0,1) 56%, rgba(0,0,0,0.82) 69%, rgba(0,0,0,0) 86%)',
                WebkitMaskImage:
                  'radial-gradient(circle, rgba(0,0,0,1) 56%, rgba(0,0,0,0.82) 69%, rgba(0,0,0,0) 86%)',
              }}
            >
              <img
                src={breakOrbImg}
                alt=""
                draggable={false}
                className="w-full h-full object-cover scale-[1.31] mix-blend-screen"
              />
            </div>
          )}
        </div>

        {/* Timer centered vertically & horizontally inside the rainbow orb */}
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center pointer-events-none select-none">
          <div className="max-w-[78%] flex flex-col items-center justify-center">
            <AnimatePresence mode="wait">
              {completed ? (
                <motion.div
                  key="break-complete"
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col items-center gap-1"
                >
                  <div
                    className="duezy-orb-text flex items-center gap-1.5 text-[#FBF9F5]"
                    style={{ textShadow: '0 2px 14px rgba(3, 6, 13, 0.72)' }}
                  >
                    <Sparkles className="h-4 w-4 text-[#FBF9F5]" />
                    <span className="text-sm sm:text-base font-semibold tracking-tight">Break complete</span>
                  </div>
                  <span
                    className="duezy-orb-text text-[11px] sm:text-xs text-[#F5F2EC]/90"
                    style={{ textShadow: '0 1px 10px rgba(3, 6, 13, 0.68)' }}
                  >
                    Take your time returning.
                  </span>
                </motion.div>
              ) : (
                <motion.div
                  key="break-timer"
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="flex flex-col items-center justify-center"
                >
                  <span
                    className="duezy-orb-text text-[10px] sm:text-[11px] font-semibold text-[#F5F2EC]/90 tracking-[0.22em] uppercase"
                    style={{ textShadow: '0 1px 10px rgba(3, 6, 13, 0.7)' }}
                  >
                    REST
                  </span>
                  <span
                    className={`duezy-orb-text ${isCompact ? 'text-[2.1rem] my-1' : 'text-[2.65rem] sm:text-[3.1rem] my-1.5'} font-semibold tracking-tight text-white tabular-nums leading-none`}
                    style={{ textShadow: '0 2px 16px rgba(3, 6, 13, 0.78)' }}
                  >
                    {formatBreakTime(remaining)}
                  </span>
                  <span
                    className="duezy-orb-text text-[11px] sm:text-xs font-medium text-[#F5F2EC]/90"
                    style={{ textShadow: '0 1px 10px rgba(3, 6, 13, 0.7)' }}
                  >
                    {running ? 'Breathe slowly' : 'Pause & unwind'}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Break Duration Selector */}
      <div className="flex flex-wrap items-center justify-center gap-2 mt-1 sm:mt-2">
        {BREAK_PRESETS.map((mins) => {
          const active = selectedMinutes === mins
          return (
            <button
              key={mins}
              type="button"
              disabled={running}
              onClick={() => selectDuration(mins)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                active
                  ? 'bg-[#B8A8D9] dark:bg-[#263548] text-[#242424] dark:text-[#F2F4F7] border border-[#B8A8D9] dark:border-[#344459] shadow-sm'
                  : 'bg-[#FFFFFF] dark:bg-[#111925] text-[#42413F] dark:text-[#9AA6B5] hover:bg-[#E8E3F0] dark:hover:bg-[#202C3B] dark:hover:text-[#F2F4F7] border border-[#DEDAD2] dark:border-[#263242]'
              }`}
            >
              {mins} min
            </button>
          )
        })}
      </div>

      {/* Timer Controls */}
      <div className="flex flex-wrap items-center justify-center gap-4 mt-4 sm:mt-5">
        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset break timer"
          className="w-11 h-11 rounded-full bg-[#FFFFFF] dark:bg-[#111925] border border-[#DEDAD2] dark:border-[#263242] flex items-center justify-center text-[#242424] dark:text-[#9AA6B5] hover:bg-[#E8E3F0] hover:border-[#B8A8D9] dark:hover:bg-[#202C3B] dark:hover:border-[#344459] dark:hover:text-[#F2F4F7] shadow-sm transition-all active:scale-95"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={handleToggle}
          aria-label={running ? 'Pause break' : 'Start break'}
          className="w-14 h-14 rounded-full bg-[#FFFFFF] dark:bg-[#DCE3EB] border border-[#DEDAD2] dark:border-transparent text-[#242424] dark:text-[#101722] hover:bg-[#E8E3F0] hover:border-[#B8A8D9] dark:hover:bg-[#C5D0DD] flex items-center justify-center shadow-[0_10px_28px_-10px_rgba(36,36,36,0.18)] hover:scale-105 transition-all active:scale-95"
        >
          {running ? (
            <Pause className="w-6 h-6 fill-current" />
          ) : (
            <Play className="w-6 h-6 fill-current ml-0.5" />
          )}
        </button>

        {completed && (
          <motion.button
            type="button"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            onClick={onReturnToFocus}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#EAE7E0] dark:bg-[#182231] hover:bg-[#E8E3F0] dark:hover:bg-[#202C3B] border border-[#DEDAD2] dark:border-[#263242] text-xs font-medium text-[#242424] dark:text-[#F2F4F7] transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Focus
          </motion.button>
        )}
      </div>

      {/* Gentle Optional Suggestions */}
      <div className="w-full max-w-lg mt-5 sm:mt-6 pt-1 space-y-2.5">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#77736E] dark:text-[#748194]">
          A moment for yourself
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {BREAK_SUGGESTIONS.map((item) => (
            <span
              key={item}
              className="px-3.5 py-1.5 rounded-full text-xs text-[#77736E] dark:text-[#9AA6B5] bg-[#FFFFFF] dark:bg-[#111925] border border-[#DEDAD2] dark:border-[#263242]"
            >
              {item}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  )
}
