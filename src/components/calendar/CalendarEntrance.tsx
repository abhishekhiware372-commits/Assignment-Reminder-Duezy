import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'

interface CalendarEntranceProps {
  onRevealStart: () => void
  onComplete: () => void
}

interface MonthSheetData {
  key: string
  monthLabel: string
  yearLabel: number
  cells: (number | null)[]
  todayDay: number | null
}

function buildSheetData(year: number, month: number, todayDay: number | null): MonthSheetData {
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: (number | null)[] = []
  for (let i = 0; i < firstDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)

  return {
    key: `${year}-${month}`,
    monthLabel: new Date(year, month, 1).toLocaleString('en-US', { month: 'long' }),
    yearLabel: year,
    cells,
    todayDay,
  }
}

function SheetFace({
  sheet,
  isCurrent,
}: {
  sheet: MonthSheetData
  isCurrent?: boolean
}) {
  return (
    <div
      className="duezy-calendar-sheet-face w-full h-full rounded-b-2xl rounded-t-sm p-4 sm:p-5 flex flex-col justify-between overflow-hidden"
      style={{
        background: isCurrent
          ? 'linear-gradient(165deg, rgba(16, 28, 54, 0.98) 0%, rgba(8, 14, 30, 0.99) 100%)'
          : 'linear-gradient(165deg, rgba(14, 24, 46, 0.97) 0%, rgba(7, 12, 26, 0.99) 100%)',
        border: isCurrent
          ? '1px solid rgba(56, 189, 248, 0.34)'
          : '1px solid rgba(59, 130, 246, 0.18)',
        boxShadow: isCurrent
          ? '0 24px 50px -12px rgba(0, 0, 0, 0.85), 0 0 32px -6px rgba(56, 189, 248, 0.24), inset 0 1px 0 rgba(186, 230, 253, 0.14)'
          : '0 16px 34px -10px rgba(0, 0, 0, 0.8), inset 0 1px 0 rgba(147, 197, 253, 0.08)',
      }}
    >
      {/* Sheet Month Header */}
      <div className="flex items-baseline justify-between border-b border-blue-500/15 pb-2.5">
        <span className="text-base sm:text-lg font-semibold tracking-tight text-white">
          {sheet.monthLabel}
        </span>
        <span className="text-xs font-medium text-sky-400/85 tabular-nums">
          {sheet.yearLabel}
        </span>
      </div>

      {/* Weekday Row */}
      <div className="grid grid-cols-7 text-center text-[10px] font-medium text-slate-500 pt-2 pb-1">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
          <span key={idx}>{d}</span>
        ))}
      </div>

      {/* Mini Date Grid */}
      <div className="grid grid-cols-7 gap-y-1 text-center flex-1 items-center">
        {sheet.cells.slice(0, 42).map((day, idx) => {
          if (!day) return <span key={idx} className="h-5 sm:h-6" />
          const isToday = isCurrent && sheet.todayDay === day
          return (
            <span
              key={idx}
              className={`mx-auto w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-[10px] sm:text-[11px] tabular-nums ${
                isToday
                  ? 'bg-blue-500 text-white font-semibold shadow-[0_0_12px_rgba(59,130,246,0.9)]'
                  : 'text-slate-300/85'
              }`}
            >
              {day}
            </span>
          )
        })}
      </div>
    </div>
  )
}

// Total sequence duration: 3.2s as one unbroken GPU keyframe timeline
const TOTAL_DURATION = 3.2
// Decelerating page flip delays (in seconds)
const FLIP_DELAYS = [0.30, 0.49, 0.70, 0.93, 1.18]
const FLIP_DURATION = 0.46

export function CalendarEntrance({
  onRevealStart,
  onComplete,
}: CalendarEntranceProps) {
  const useMobileAnimation = typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches
  const [interactiveCleared, setInteractiveCleared] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const doneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onRevealRef = useRef(onRevealStart)
  const onCompleteRef = useRef(onComplete)
  const dismissedRef = useRef(false)
  const completionCalledRef = useRef(false)

  useEffect(() => {
    onRevealRef.current = onRevealStart
    onCompleteRef.current = onComplete
  }, [onRevealStart, onComplete])

  const { pastSheets, currentSheet } = useMemo(() => {
    const now = new Date()
    const y = now.getFullYear()
    const m = now.getMonth()
    const d = now.getDate()

    const past: MonthSheetData[] = []
    for (let offset = 5; offset >= 1; offset--) {
      const dt = new Date(y, m - offset, 1)
      past.push(buildSheetData(dt.getFullYear(), dt.getMonth(), null))
    }
    return {
      pastSheets: past,
      currentSheet: buildSheetData(y, m, d),
    }
  }, [])

  useEffect(() => {
    // At 2.50s (t = 0.78), release pointer capture and start expanding the real Calendar UI
    revealTimerRef.current = setTimeout(() => {
      setInteractiveCleared(true)
      onRevealRef.current()
    }, 2500)

    // At 3.24s, unmount overlay cleanly
    doneTimerRef.current = setTimeout(() => {
      onCompleteRef.current()
    }, 3240)

    return () => {
      if (revealTimerRef.current !== null) clearTimeout(revealTimerRef.current)
      if (doneTimerRef.current !== null) clearTimeout(doneTimerRef.current)
    }
  }, [])

  const handleDismiss = () => {
    if (dismissedRef.current) return
    dismissedRef.current = true
    if (revealTimerRef.current !== null) clearTimeout(revealTimerRef.current)
    if (doneTimerRef.current !== null) clearTimeout(doneTimerRef.current)
    setInteractiveCleared(true)
    onRevealRef.current()
    setDismissed(true)
  }

  const content = (
    <motion.div
      initial={{ opacity: 0 }}
      animate={dismissed ? { opacity: 0, scale: 0.96 } : { opacity: [0, 1, 1, 0] }}
      transition={dismissed
        ? { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
        : {
            duration: TOTAL_DURATION,
            times: [0, 0.09, 0.78, 1],
            ease: 'linear',
          }}
      onAnimationComplete={() => {
        if (dismissed && !completionCalledRef.current) {
          completionCalledRef.current = true
          onCompleteRef.current()
        }
      }}
      onPointerDown={(event) => {
        event.preventDefault()
        event.stopPropagation()
        handleDismiss()
      }}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        handleDismiss()
      }}
      className="duezy-entrance-backdrop fixed inset-0 z-50 flex items-center justify-center overflow-hidden select-none pointer-events-auto"
      style={{
        background:
          'radial-gradient(circle at 50% 50%, rgba(8, 18, 44, 0.44) 0%, rgba(3, 6, 13, 0.28) 58%, rgba(3, 6, 13, 0.14) 100%)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        perspective: 1200,
      }}
    >
      {/* Subtle skip button */}
      {!interactiveCleared && (
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute top-6 right-6 sm:right-10 px-3 py-1.5 rounded-full text-xs font-medium text-slate-400 hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 transition-colors z-40"
        >
          Skip
        </button>
      )}

      {/* Central 3D Physical Calendar Assembly — continuous appear & perspective */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 18, rotateX: 12 }}
        animate={{
          opacity: [0, 1, 1, 1],
          scale: [0.9, 1, 1, 1],
          y: [18, 0, 0, 0],
          rotateX: [12, 6, 6, 0],
        }}
        transition={{
          duration: TOTAL_DURATION,
          times: [0, 0.11, 0.62, 1],
          ease: 'easeOut',
        }}
        className="relative w-[275px] sm:w-[340px] h-[270px] sm:h-[310px]"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Physical Calendar Base & Stacked Page Edges — recedes smoothly when page detaches */}
        <motion.div
          animate={{
            opacity: [1, 1, 0, 0],
            scale: [1, 1, 0.92, 0.92],
            y: [0, 0, 22, 22],
          }}
          transition={{
            duration: TOTAL_DURATION,
            times: [0, 0.62, 0.78, 1],
            ease: 'easeInOut',
          }}
          className="absolute inset-0 pointer-events-none"
        >
          <div
            className="absolute inset-x-2 -bottom-2.5 top-4 rounded-b-2xl bg-[#0B1326] border border-blue-500/15"
            style={{ boxShadow: '0 22px 45px rgba(0, 0, 0, 0.85)' }}
          />
          <div className="absolute inset-x-1 -bottom-1.5 top-2 rounded-b-2xl bg-[#0E1830] border border-blue-500/20" />

          {/* Top Metallic-Navy Binding Spine & Rings */}
          <div
            className="relative z-30 h-5 rounded-t-xl flex items-center justify-around px-8 border border-b-0 border-blue-400/25"
            style={{
              background: 'linear-gradient(180deg, #1A2B4C 0%, #0D172B 100%)',
              boxShadow: 'inset 0 1px 0 rgba(186, 230, 253, 0.2)',
            }}
          >
            {[0, 1, 2, 3].map((ring) => (
              <span
                key={ring}
                className="w-2.5 h-3.5 -mt-2 rounded-full border-2 border-sky-300/60 bg-[#040812] shadow-[0_0_8px_rgba(56,189,248,0.3)]"
              />
            ))}
          </div>
        </motion.div>

        {/* Current Month Sheet — one unbroken keyframe path: rest → settle → detach → float → expand */}
        <motion.div
          className="absolute inset-x-0 top-5 bottom-0 z-10 pointer-events-none"
          style={{ transformOrigin: '50% 50%' }}
          animate={{
            scale: [1, 1, 0.992, 1.004, 1, 1.20, 1.66],
            y: [0, 0, 2, -1, 0, -16, -26],
            rotateX: [0, 0, 2.5, -1, 0, 4, 0],
            rotateZ: [0, 0, 0, 0, 0, -1.2, 0],
            opacity: [1, 1, 1, 1, 1, 1, 0],
            ...(!useMobileAnimation ? { filter: ['blur(0px)', 'blur(0px)', 'blur(0px)', 'blur(0px)', 'blur(0px)', 'blur(0px)', 'blur(6px)'] } : {}),
          }}
          transition={{
            duration: TOTAL_DURATION,
            times: [0, 0.50, 0.54, 0.58, 0.62, 0.80, 1.0],
            ease: 'easeInOut',
          }}
        >
          <SheetFace sheet={currentSheet} isCurrent />
        </motion.div>

        {/* 5 Preceding Month Pages Flipping Upward Around Top Binding */}
        {pastSheets.map((sheet, idx) => (
          <motion.div
            key={sheet.key}
            className="absolute inset-x-0 top-5 bottom-0 pointer-events-none"
            style={{
              zIndex: 20 + (pastSheets.length - idx),
              transformOrigin: '50% 0%',
              backfaceVisibility: 'hidden',
            }}
            initial={{ rotateX: 0, opacity: 1, y: 0 }}
            animate={{
              rotateX: [0, 72, 156],
              opacity: [1, 0.94, 0],
              y: [0, -2, -8],
            }}
            transition={{
              duration: FLIP_DURATION,
              delay: FLIP_DELAYS[idx] ?? idx * 0.2,
              times: [0, 0.48, 1],
              ease: [0.34, 0.06, 0.24, 1],
            }}
          >
            <SheetFace sheet={sheet} />
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  )

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content
}
