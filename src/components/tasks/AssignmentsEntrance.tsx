import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'

interface AssignmentsEntranceProps {
  onComplete: () => void
}

interface BookSpec {
  id: string
  widthClass: string
  heightPx: number
  coverBg: string
  spineBg: string
  accentBg: string
  pageEdgeBg: string
  landY: number
  landX: number
  startX: number
  startRotZ: number
  landRotZ: number
  disperseX: number
  disperseY: number
  disperseRotZ: number
  dropDelay: number
  dropDuration: number
  disperseDelay: number
  zIndex: number
}

// 6 stylized books stacked from bottom (book-1) to top (book-6)
const BOOKS: BookSpec[] = [
  {
    id: 'book-1',
    widthClass: 'w-[185px] sm:w-[248px]',
    heightPx: 30,
    coverBg: 'linear-gradient(135deg, #0F1D3D 0%, #091228 100%)',
    spineBg: '#162C5B',
    accentBg: 'rgba(56, 189, 248, 0.55)',
    pageEdgeBg: '#CBD5E1',
    landY: 0,
    landX: -6,
    startX: -42,
    startRotZ: -12,
    landRotZ: -1.8,
    disperseX: -260,
    disperseY: 165,
    disperseRotZ: -18,
    dropDelay: 0.08,
    dropDuration: 0.62,
    disperseDelay: 0.25,
    zIndex: 1,
  },
  {
    id: 'book-2',
    widthClass: 'w-[172px] sm:w-[230px]',
    heightPx: 26,
    coverBg: 'linear-gradient(135deg, #161E2E 0%, #0C111C 100%)',
    spineBg: '#232F46',
    accentBg: 'rgba(148, 163, 184, 0.5)',
    pageEdgeBg: '#D8E2EE',
    landY: -27,
    landX: 10,
    startX: 48,
    startRotZ: 14,
    landRotZ: 2.2,
    disperseX: 270,
    disperseY: 155,
    disperseRotZ: 16,
    dropDelay: 0.22,
    dropDuration: 0.60,
    disperseDelay: 0.20,
    zIndex: 2,
  },
  {
    id: 'book-3',
    widthClass: 'w-[178px] sm:w-[238px]',
    heightPx: 28,
    coverBg: 'linear-gradient(135deg, #152D64 0%, #0D1D45 100%)',
    spineBg: '#1E40AF',
    accentBg: 'rgba(125, 211, 252, 0.7)',
    pageEdgeBg: '#E2E8F0',
    landY: -52,
    landX: -8,
    startX: -28,
    startRotZ: -9,
    landRotZ: -2.6,
    disperseX: -240,
    disperseY: 125,
    disperseRotZ: -14,
    dropDelay: 0.36,
    dropDuration: 0.58,
    disperseDelay: 0.15,
    zIndex: 3,
  },
  {
    id: 'book-4',
    widthClass: 'w-[162px] sm:w-[216px]',
    heightPx: 24,
    coverBg: 'linear-gradient(135deg, #1C2942 0%, #10192B 100%)',
    spineBg: '#2A3F66',
    accentBg: 'rgba(96, 165, 250, 0.6)',
    pageEdgeBg: '#CBD5E1',
    landY: -75,
    landX: 8,
    startX: 36,
    startRotZ: 11,
    landRotZ: 1.5,
    disperseX: 245,
    disperseY: 110,
    disperseRotZ: 15,
    dropDelay: 0.50,
    dropDuration: 0.58,
    disperseDelay: 0.10,
    zIndex: 4,
  },
  {
    id: 'book-5',
    widthClass: 'w-[168px] sm:w-[224px]',
    heightPx: 25,
    coverBg: 'linear-gradient(135deg, #0D1B3E 0%, #071026 100%)',
    spineBg: '#1D4ED8',
    accentBg: 'rgba(186, 230, 253, 0.75)',
    pageEdgeBg: '#E2E8F0',
    landY: -97,
    landX: -3,
    startX: -44,
    startRotZ: -12,
    landRotZ: -1.1,
    disperseX: -215,
    disperseY: 90,
    disperseRotZ: -16,
    dropDelay: 0.65,
    dropDuration: 0.56,
    disperseDelay: 0.05,
    zIndex: 5,
  },
  {
    id: 'book-6',
    widthClass: 'w-[152px] sm:w-[202px]',
    heightPx: 22,
    coverBg: 'linear-gradient(135deg, #22355C 0%, #152340 100%)',
    spineBg: '#3B82F6',
    accentBg: 'rgba(224, 242, 254, 0.85)',
    pageEdgeBg: '#F1F5F9',
    landY: -118,
    landX: 4,
    startX: 30,
    startRotZ: 14,
    landRotZ: 2.8,
    disperseX: 225,
    disperseY: 70,
    disperseRotZ: 18,
    dropDelay: 0.80,
    dropDuration: 0.58,
    disperseDelay: 0,
    zIndex: 6,
  },
]

function StylizedBook({
  book,
  dispersing,
}: {
  book: BookSpec
  dispersing: boolean
}) {
  const useMobileAnimation = typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches
  return (
    <motion.div
      className={`absolute bottom-0 left-1/2 -translate-x-1/2 ${book.widthClass} select-none pointer-events-none`}
      style={{
        height: book.heightPx,
        zIndex: book.zIndex,
        transformOrigin: 'center center',
        perspective: 900,
      }}
      initial={{
        x: book.startX,
        y: -780,
        rotateZ: book.startRotZ,
        rotateX: 16,
        opacity: 0,
      }}
      animate={
        dispersing
          ? {
              x: book.landX + book.disperseX,
              y: book.landY + book.disperseY,
              rotateZ: book.disperseRotZ,
              rotateX: 8,
              opacity: 0,
              ...(!useMobileAnimation ? { filter: 'blur(4px)' } : {}),
            }
          : {
              x: [book.startX, book.landX, book.landX, book.landX],
              y: [-780, book.landY, book.landY - 7, book.landY],
              rotateZ: [book.startRotZ, book.landRotZ * 1.4, book.landRotZ * 0.9, book.landRotZ],
              rotateX: [16, 4, 5, 5],
              opacity: [0, 1, 1, 1],
            }
      }
      transition={
        dispersing
          ? {
              duration: 0.62,
              delay: book.disperseDelay,
              ease: [0.25, 0.1, 0.25, 1],
            }
          : {
              duration: book.dropDuration,
              delay: book.dropDelay,
              times: [0, 0.70, 0.86, 1],
              ease: [0.45, 0.05, 0.55, 0.95],
            }
      }
    >
      {/* 3D Book Volume */}
      <div
        className="relative w-full h-full rounded-[4px] overflow-hidden"
        style={{
          background: book.coverBg,
          boxShadow:
            '0 12px 24px -6px rgba(0, 0, 0, 0.85), 0 2px 6px rgba(2, 6, 23, 0.9), inset 0 1px 0 rgba(191, 219, 254, 0.16)',
          border: '1px solid rgba(96, 165, 250, 0.18)',
        }}
      >
        {/* Left hardcover spine */}
        <div
          className="absolute inset-y-0 left-0 w-4 sm:w-5"
          style={{
            background: book.spineBg,
            boxShadow: 'inset -2px 0 5px rgba(0, 0, 0, 0.45)',
          }}
        />

        {/* Foil spine accent band */}
        <div
          className="absolute top-[22%] bottom-[22%] left-1 w-1 sm:w-1.5 rounded-full"
          style={{ background: book.accentBg }}
        />

        {/* Top cover bevel highlight */}
        <div
          className="absolute top-0 left-4 sm:left-5 right-0 h-[5px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(186, 230, 253, 0.14) 0%, rgba(15, 23, 42, 0) 100%)',
          }}
        />

        {/* Realistic recessed page block on the right/front edge */}
        <div
          className="absolute right-0.5 top-[4px] bottom-[4px] left-7 sm:left-9 rounded-r-[2px]"
          style={{
            background: `repeating-linear-gradient(180deg, ${book.pageEdgeBg} 0px, ${book.pageEdgeBg} 1.5px, #94A3B8 1.5px, #94A3B8 2.8px)`,
            boxShadow:
              'inset 4px 0 8px rgba(15, 23, 42, 0.55), inset 0 1px 2px rgba(0, 0, 0, 0.45)',
            opacity: 0.9,
          }}
        />

        {/* Subtle bookmark ribbon tab peeking out on select books */}
        {(book.id === 'book-3' || book.id === 'book-5') && (
          <div
            className="absolute -bottom-1 right-6 sm:right-8 w-2 h-2.5 rounded-b-[1px]"
            style={{
              background: book.accentBg,
              boxShadow: '0 2px 6px rgba(56, 189, 248, 0.45)',
            }}
          />
        )}
      </div>
    </motion.div>
  )
}

/**
 * Sequenced entrance stages (strictly ordered, no overlapping prematurely):
 * - 'pile':       Books fall (0–1380ms) + settle & pause visibly (1380–2260ms, ~880ms pause)
 * - 'dispersing': Books smoothly fan away (2260–3130ms, ~870ms) and backdrop clears
 * - 'done':       Overlay unmounts and triggers full-screen bottom-to-top page reveal
 */
export function AssignmentsEntrance({ onComplete }: AssignmentsEntranceProps) {
  const [stage, setStage] = useState<'pile' | 'dispersing' | 'done'>('pile')
  const [dismissed, setDismissed] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onCompleteRef = useRef(onComplete)
  const dismissedRef = useRef(false)
  const completionCalledRef = useRef(false)
  useEffect(() => { onCompleteRef.current = onComplete }, [onComplete])

  useEffect(() => {
    // 1. Wait for all books to fall + settle (1380ms) + visible pile pause (880ms) = 2260ms
    timerRef.current = setTimeout(() => {
      setStage('dispersing')
      // 2. Wait for smooth dispersal (max delay 250ms + duration 620ms = 870ms) before revealing page
      timerRef.current = setTimeout(() => {
        setStage('done')
        onCompleteRef.current()
      }, 880)
    }, 2260)

    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current)
    }
  }, [])

  const handleSkip = () => {
    if (dismissedRef.current) return
    dismissedRef.current = true
    if (timerRef.current !== null) clearTimeout(timerRef.current)
    setDismissed(true)
  }

  const dispersing = stage === 'dispersing' || stage === 'done'

  const content = (
    <AnimatePresence>
      {stage !== 'done' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={dismissed ? { opacity: 0, scale: 0.96 } : { opacity: dispersing ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: dismissed ? 0.28 : dispersing ? 0.54 : 0.24,
            delay: dismissed || !dispersing ? 0 : 0.34,
            ease: [0.22, 1, 0.36, 1],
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
            handleSkip()
          }}
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            handleSkip()
          }}
          className="duezy-entrance-backdrop fixed inset-0 z-50 overflow-hidden select-none pointer-events-auto"
          style={{
            background:
              'radial-gradient(circle at 50% 66%, rgba(8, 18, 42, 0.42) 0%, rgba(3, 6, 13, 0.28) 58%, rgba(3, 6, 13, 0.14) 100%)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
          }}
        >
          {/* Subtle skip button */}
          <button
            type="button"
            onClick={handleSkip}
            className="absolute top-6 right-6 sm:right-10 px-3 py-1.5 rounded-full text-xs font-medium text-slate-400 hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 transition-colors z-30"
          >
            Skip
          </button>

          {/* Lower-center stage anchor for the book pile */}
          <div className="absolute inset-x-0 bottom-[22vh] sm:bottom-[24vh] flex items-end justify-center pointer-events-none">
            <div className="relative w-[260px] sm:w-[320px] h-[180px]">
              {/* Soft ground shadow beneath the pile */}
              <motion.div
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{
                  opacity: dispersing ? 0 : 0.85,
                  scale: dispersing ? 1.15 : 1,
                }}
                transition={{
                  duration: dispersing ? 0.55 : 0.65,
                  delay: dispersing ? 0.16 : 0.35,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-[210px] sm:w-[270px] h-7 rounded-full blur-xl"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(2, 6, 23, 0.9) 0%, rgba(37, 99, 235, 0.22) 55%, transparent 80%)',
                }}
              />

              {BOOKS.map((book) => (
                <StylizedBook key={book.id} book={book} dispersing={dispersing} />
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content
}
