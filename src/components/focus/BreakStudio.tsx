import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, Pause, Play, RotateCcw, Sparkles } from 'lucide-react'
import breakOrbImg from '../../assets/break-orb.jpg'

const BREAK_PRESETS = [5, 10, 15, 20] as const

const BREAK_SUGGESTIONS = [
  'Stretch a little',
  'Rest your eyes',
  'Take a short walk',
  'Drink some water',
  'Do absolutely nothing',
] as const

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
}

/**
 * Living energy sphere powered by the Break Studio orb asset.
 * Uses subtle breathing scale, shifting ambient glow, and a soft
 * counter-drifting screen-blended shimmer layer while keeping the center readable.
 */
function BreakOrb({ size, running, completed }: BreakOrbProps) {
  const active = running && !completed
  const orbDiameter = Math.round(size * 0.9)

  return (
    <div
      className="relative flex items-center justify-center pointer-events-none select-none"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* Soft breathing ambient outer aura */}
      <motion.div
        className="absolute inset-[6%] rounded-full blur-2xl"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(139,92,246,0.14) 46%, rgba(30,64,175,0.16) 68%, rgba(3,6,13,0) 85%)',
        }}
        animate={
          completed
            ? { opacity: 0.45, scale: 0.95 }
            : active
              ? { opacity: [0.68, 0.92, 0.68], scale: [0.98, 1.07, 0.98] }
              : { opacity: [0.48, 0.66, 0.48], scale: [0.98, 1.03, 0.98] }
        }
        transition={
          completed
            ? { duration: 1.4, ease: [0.22, 1, 0.36, 1] }
            : { duration: active ? 7 : 10, repeat: Infinity, ease: 'easeInOut' }
        }
      />

      {/* Feathered circular sphere frame — blends seamlessly into dark background */}
      <div
        className="relative rounded-full overflow-hidden flex items-center justify-center"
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
            completed
              ? {
                  scale: 1.29,
                  y: 0,
                  opacity: 0.66,
                  filter: 'brightness(0.84) saturate(0.95)',
                }
              : active
                ? {
                    scale: [1.31, 1.355, 1.31],
                    y: [0, -3, 0],
                    opacity: [0.92, 1, 0.92],
                    filter: [
                      'brightness(1.02) saturate(1.05)',
                      'brightness(1.13) saturate(1.14)',
                      'brightness(1.02) saturate(1.05)',
                    ],
                  }
                : {
                    scale: [1.31, 1.335, 1.31],
                    y: [0, -2, 0],
                    opacity: [0.84, 0.92, 0.84],
                    filter: [
                      'brightness(0.92) saturate(1.0)',
                      'brightness(1.0) saturate(1.05)',
                      'brightness(0.92) saturate(1.0)',
                    ],
                  }
          }
          transition={
            completed
              ? { duration: 1.4, ease: [0.22, 1, 0.36, 1] }
              : { duration: active ? 7 : 10, repeat: Infinity, ease: 'easeInOut' }
          }
        />

        {/* Subtle layered fluid shimmer using the same asset */}
        <motion.img
          src={breakOrbImg}
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover mix-blend-screen pointer-events-none"
          animate={
            completed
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
            completed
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
}

interface BreakStudioProps {
  onReturnToFocus: () => void
}

export function BreakStudio({ onReturnToFocus }: BreakStudioProps) {
  const prefersReduced = useReducedMotion()
  const [selectedMinutes, setSelectedMinutes] = useState<number>(10)
  const [remaining, setRemaining] = useState<number>(10 * 60)
  const [running, setRunning] = useState<boolean>(false)
  const [completed, setCompleted] = useState<boolean>(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const orbWrapRef = useRef<HTMLDivElement>(null)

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

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) clearInterval(intervalRef.current)
      return
    }

    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current)
          setRunning(false)
          setCompleted(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [running])

  const selectDuration = (mins: number) => {
    setRunning(false)
    setCompleted(false)
    setSelectedMinutes(mins)
    setRemaining(mins * 60)
  }

  const handleReset = () => {
    setRunning(false)
    setCompleted(false)
    setRemaining(selectedMinutes * 60)
  }

  const handleToggle = () => {
    if (completed) {
      setCompleted(false)
      setRemaining(selectedMinutes * 60)
      setRunning(true)
      return
    }
    setRunning((r) => !r)
  }

  const isCompact = orbSize < 252

  return (
    <motion.div
      ref={orbWrapRef}
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-2xl mx-auto flex flex-col items-center text-center px-1 pt-1 pb-2"
    >
      {/* Quiet Heading */}
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-white">
          Take a moment.
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          You don&apos;t have to do anything right now.
        </p>
      </div>

      {/* Central Breathing Luminous Orb + Timer */}
      <div
        className="relative flex items-center justify-center shrink-0 mt-3 sm:mt-4"
        style={{ width: orbSize, height: orbSize }}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          {!prefersReduced ? (
            <BreakOrb size={orbSize} running={running} completed={completed} />
          ) : (
            <div
              className={`rounded-full overflow-hidden transition-opacity duration-700 ${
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

        {/* Centered Readout */}
        <div className="relative z-10 flex flex-col items-center justify-center select-none pointer-events-none px-4">
          <AnimatePresence mode="wait">
            {completed ? (
              <motion.div
                key="break-complete"
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col items-center gap-1.5"
              >
                <Sparkles className="w-5 h-5 text-sky-300/85 mb-0.5" />
                <span className="text-lg sm:text-xl font-medium text-white tracking-tight">
                  Break complete
                </span>
                <span className="text-xs text-slate-400">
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
                className="flex flex-col items-center"
              >
                <span className="text-[11px] sm:text-xs font-medium text-sky-300/80 tracking-widest uppercase">
                  Rest
                </span>
                <span
                  className={`${
                    isCompact ? 'text-[2.15rem] my-1' : 'text-[2.75rem] sm:text-[3.25rem] my-1.5'
                  } font-semibold tracking-tight text-white tabular-nums leading-none drop-shadow-[0_2px_20px_rgba(3,6,13,0.95)]`}
                >
                  {formatBreakTime(remaining)}
                </span>
                <span className="text-[11px] sm:text-xs text-slate-400">
                  {running ? 'Breathe slowly' : 'Pause & unwind'}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Break Duration Selector (pulled slightly into orb's transparent canvas margin for balanced rhythm) */}
      <div className="flex flex-wrap items-center justify-center gap-2 -mt-2 sm:-mt-3">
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
                  ? 'bg-sky-500/25 text-sky-200 border border-sky-400/45 shadow-[0_0_18px_rgba(56,189,248,0.28)]'
                  : 'bg-white/[0.03] text-slate-400 hover:text-white hover:bg-white/[0.07] border border-blue-500/15'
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
          className="w-11 h-11 rounded-full duezy-glass flex items-center justify-center text-slate-300 hover:text-white hover:border-sky-400/40 transition-all active:scale-95"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={handleToggle}
          aria-label={running ? 'Pause break' : 'Start break'}
          className="w-14 h-14 rounded-full bg-gradient-to-b from-sky-400/90 to-blue-600/90 text-white flex items-center justify-center shadow-[0_0_28px_rgba(56,189,248,0.45)] hover:shadow-[0_0_36px_rgba(56,189,248,0.65)] hover:scale-105 transition-all active:scale-95"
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
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-blue-600/25 hover:bg-blue-600/40 border border-sky-400/35 text-xs font-medium text-sky-200 transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Focus
          </motion.button>
        )}
      </div>

      {/* Gentle Optional Suggestions */}
      <div className="w-full max-w-lg mt-6 sm:mt-7 pt-2 space-y-2.5">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
          A moment for yourself
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {BREAK_SUGGESTIONS.map((item) => (
            <span
              key={item}
              className="px-3.5 py-1.5 rounded-full text-xs text-slate-400 bg-white/[0.025] border border-blue-500/10"
            >
              {item}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  )
}
