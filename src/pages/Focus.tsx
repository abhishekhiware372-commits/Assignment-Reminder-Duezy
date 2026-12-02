import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ChevronUp,
  Code2,
  GraduationCap,
  Pause,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react'
import { useDuezy } from '../context/DuezyContext'
import { BreakStudio } from '../components/focus/BreakStudio'

const PRESET_MINUTES = [15, 25, 30, 45, 60, 90]

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0')
  const s = Math.floor(seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

// ─── Utility ────────────────────────────────────────────────────────────────


// ─── FocusRing ──────────────────────────────────────────────────────────────
// Canvas-driven ring made of luminous tilted-ellipse ribbons.
// Radii (a, b) are fractions of C = size / 2 and stay outside ~0.62*C so the
// center stays wide open and dark around the timer readout at every viewport.

interface FocusRingProps {
  size: number
  paused: boolean
  progress: number  // 0–1 session completion
}

type Ribbon = {
  // Ellipse geometry (fractions of half-size C)
  a: number; b: number      // semi-major / semi-minor axes (0.66..0.86 keeps wide open core)
  tilt: number              // initial rotation of ellipse (radians)
  tiltSpeed: number         // continuous angular rotation speed (rad/s), sign = direction
  cx: number; cy: number    // subtle asymmetry offset (fraction of C)
  // Organic breathing & drift
  tiltDrift: number
  tiltFreq: number
  aAmp: number; bAmp: number; aFreq: number; bFreq: number
  waveSpeed: number         // travelling organic curvature speed
  // Energy crest flow
  speed: number             // highlight travel speed (rad/s), sign = direction
  hasCrest: boolean         // whether ribbon carries a tapered bright energy surge
  // Colour (RGB tuples)
  bloom: [number, number, number]
  glow:  [number, number, number]
  core:  [number, number, number]
  // Base widths (scaled smoothly against 380px reference size)
  bloomW: number; coreW: number
  baseAlpha: number
}

const RIBBONS: Ribbon[] = [
  // ① Primary luminous cyan ribbon — smooth CW rotation
  {
    a: 0.81, b: 0.70, tilt: -0.44, tiltSpeed: 0.22,
    cx: 0.02, cy: -0.014,
    tiltDrift: 0.07, tiltFreq: 0.24,
    aAmp: 0.018, bAmp: 0.018, aFreq: 0.28, bFreq: 0.34,
    waveSpeed: 0.95, speed: 0.96, hasCrest: true,
    bloom: [16, 78, 215], glow: [28, 152, 242], core: [145, 222, 255],
    bloomW: 32, coreW: 2.7, baseAlpha: 0.96,
  },
  // ② Intertwined electric-cyan ribbon — counter-rotating CCW
  {
    a: 0.825, b: 0.68, tilt: 0.35, tiltSpeed: -0.17,
    cx: -0.02, cy: 0.015,
    tiltDrift: 0.08, tiltFreq: 0.21,
    aAmp: 0.016, bAmp: 0.020, aFreq: 0.32, bFreq: 0.26,
    waveSpeed: -0.82, speed: -0.78, hasCrest: true,
    bloom: [12, 62, 198], glow: [24, 128, 228], core: [125, 206, 255],
    bloomW: 34, coreW: 2.5, baseAlpha: 0.92,
  },
  // ③ Diagonal cyan weave — faster CW rotation
  {
    a: 0.785, b: 0.72, tilt: -0.98, tiltSpeed: 0.28,
    cx: 0.012, cy: 0.018,
    tiltDrift: 0.08, tiltFreq: 0.27,
    aAmp: 0.018, bAmp: 0.016, aFreq: 0.24, bFreq: 0.38,
    waveSpeed: 1.15, speed: 1.18, hasCrest: true,
    bloom: [18, 74, 208], glow: [42, 166, 246], core: [175, 232, 255],
    bloomW: 26, coreW: 2.1, baseAlpha: 0.86,
  },
  // ④ Sweeping icy outer trace — reverse CCW rotation
  {
    a: 0.85, b: 0.67, tilt: 0.80, tiltSpeed: -0.13,
    cx: -0.014, cy: -0.014,
    tiltDrift: 0.05, tiltFreq: 0.18,
    aAmp: 0.012, bAmp: 0.014, aFreq: 0.36, bFreq: 0.22,
    waveSpeed: -0.68, speed: -0.64, hasCrest: true,
    bloom: [10, 44, 175], glow: [28, 108, 222], core: [148, 214, 255],
    bloomW: 20, coreW: 1.4, baseAlpha: 0.64,
  },
  // ⑤ Inner silk filament — CW flow with luminous crest
  {
    a: 0.755, b: 0.705, tilt: 0.12, tiltSpeed: 0.19,
    cx: 0.008, cy: 0.01,
    tiltDrift: 0.09, tiltFreq: 0.29,
    aAmp: 0.016, bAmp: 0.016, aFreq: 0.30, bFreq: 0.40,
    waveSpeed: 0.78, speed: 0.84, hasCrest: true,
    bloom: [20, 82, 205], glow: [64, 172, 248], core: [202, 238, 255],
    bloomW: 14, coreW: 1.0, baseAlpha: 0.54,
  },
  // ⑥ Delicate outer hairline trail — slow CCW rotation
  {
    a: 0.86, b: 0.66, tilt: -0.21, tiltSpeed: -0.10,
    cx: 0.014, cy: 0.006,
    tiltDrift: 0.06, tiltFreq: 0.22,
    aAmp: 0.010, bAmp: 0.012, aFreq: 0.26, bFreq: 0.31,
    waveSpeed: -0.60, speed: -0.54, hasCrest: false,
    bloom: [14, 62, 192], glow: [48, 154, 240], core: [178, 226, 255],
    bloomW: 10, coreW: 0.8, baseAlpha: 0.44,
  },
]

const STEPS = 180
const CREST_STEPS = 24
const CREST_SPAN = 1.82 // ~104 deg curved energy surge along a ribbon

function evalRibbonPoint(
  theta: number,
  ex: number,
  ey: number,
  ea: number,
  eb: number,
  cosT: number,
  sinT: number,
  wavePhase: number,
) {
  // Subtle organic wave keeps ribbons sculptural without intruding into center
  const wave = 1 + 0.016 * Math.sin(2 * theta - wavePhase)
  const lx = ea * wave * Math.cos(theta)
  const ly = eb * wave * Math.sin(theta)
  return {
    x: ex + lx * cosT - ly * sinT,
    y: ey + lx * sinT + ly * cosT,
  }
}

function FocusRing({ size, paused, progress }: FocusRingProps) {
  const canvasRef    = useRef<HTMLCanvasElement>(null)
  const rafRef       = useRef<number | null>(null)
  const lastNowRef   = useRef<number | null>(null)
  const animTimeRef  = useRef<number>(0)
  const speedScaleRef = useRef<number>(paused ? 0.58 : 1.0)
  const pauseFadeRef = useRef<number>(paused ? 0.82 : 1.0)
  const pausedRef    = useRef(paused)
  const progressRef  = useRef(progress)
  const ptsRef       = useRef<Float32Array>(new Float32Array((STEPS + 1) * 2))

  useEffect(() => { pausedRef.current   = paused   }, [paused])
  useEffect(() => { progressRef.current = progress }, [progress])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width  = size * dpr
    canvas.height = size * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const C = size / 2
    const scale = size / 380
    const coreScale = Math.max(0.75, scale)
    const pts = ptsRef.current

    lastNowRef.current = performance.now()

    const draw = (now: number) => {
      const prevNow = lastNowRef.current ?? now
      const dt = Math.min(0.05, Math.max(0, (now - prevNow) / 1000))
      lastNowRef.current = now

      // Smoothly ease speed & brightness when toggling pause/play (no jumps or freezes)
      const targetSpeed = pausedRef.current ? 0.58 : 1.0
      speedScaleRef.current += (targetSpeed - speedScaleRef.current) * 0.08
      animTimeRef.current += dt * speedScaleRef.current
      const rawT = animTimeRef.current

      const targetPauseFade = pausedRef.current ? 0.82 : 1.0
      pauseFadeRef.current += (targetPauseFade - pauseFadeRef.current) * 0.08
      const globalFade = pauseFadeRef.current

      ctx.clearRect(0, 0, size, size)

      // ── Ring-shaped ambient glow (smooth cosine-like stops, zero Mach bands) ─
      const ambP = 0.52 + 0.16 * Math.sin(rawT * 0.9)
      const aura = ctx.createRadialGradient(C, C, C * 0.18, C, C, C * 0.96)
      aura.addColorStop(0,    'rgba(3, 6, 13, 0)')
      aura.addColorStop(0.32, `rgba(12, 42, 118, ${ambP * 0.04 * globalFade})`)
      aura.addColorStop(0.56, `rgba(24, 96, 224, ${ambP * 0.18 * globalFade})`)
      aura.addColorStop(0.72, `rgba(28, 108, 232, ${ambP * 0.22 * globalFade})`)
      aura.addColorStop(0.86, `rgba(16, 60, 172, ${ambP * 0.10 * globalFade})`)
      aura.addColorStop(1,    'rgba(2, 4, 9, 0)')
      ctx.fillStyle = aura
      ctx.beginPath()
      ctx.arc(C, C, C * 0.96, 0, Math.PI * 2)
      ctx.fill()

      // ── Continuous global precession rotation ─────────────────────────────
      const globalRot = rawT * 0.06
      ctx.save()
      ctx.translate(C, C)
      ctx.rotate(globalRot)
      ctx.translate(-C, -C)

      // ── Draw ribbons with additive blending ───────────────────────────────
      RIBBONS.forEach((rb, ri) => {
        const ea = C * (rb.a + rb.aAmp * Math.sin(rawT * rb.aFreq + ri * 1.3))
        const eb = C * (rb.b + rb.bAmp * Math.sin(rawT * rb.bFreq + ri * 2.1))
        const et = rb.tilt + rawT * rb.tiltSpeed + rb.tiltDrift * Math.sin(rawT * rb.tiltFreq + ri * 0.8)
        const ex = C + rb.cx * C * Math.cos(rawT * 0.25 + ri)
        const ey = C + rb.cy * C * Math.sin(rawT * 0.22 + ri)
        const cosT = Math.cos(et)
        const sinT = Math.sin(et)
        const wavePhase = rawT * rb.waveSpeed + ri * 1.7

        for (let i = 0; i <= STEPS; i++) {
          const theta = (i / STEPS) * Math.PI * 2
          const p = evalRibbonPoint(theta, ex, ey, ea, eb, cosT, sinT, wavePhase)
          pts[i * 2]     = p.x
          pts[i * 2 + 1] = p.y
        }

        const breathe = 1 + 0.10 * Math.sin(rawT * 0.85 + ri * 1.9)
        const alpha   = rb.baseAlpha * breathe * globalFade
        const bloomW  = rb.bloomW * scale
        const coreW   = rb.coreW * coreScale

        ctx.beginPath()
        ctx.moveTo(pts[0], pts[1])
        for (let i = 1; i <= STEPS; i++) ctx.lineTo(pts[i * 2], pts[i * 2 + 1])
        ctx.closePath()
        ctx.lineCap  = 'round'
        ctx.lineJoin = 'round'
        ctx.setLineDash([])

        ctx.globalCompositeOperation = 'lighter'

        // Layer 1 — wide deep electric-blue bloom
        ctx.globalAlpha = Math.min(1, alpha * 0.07)
        ctx.lineWidth   = bloomW
        ctx.strokeStyle = `rgb(${rb.bloom[0]},${rb.bloom[1]},${rb.bloom[2]})`
        ctx.stroke()

        // Layer 2 — mid sapphire/cyan glow
        ctx.globalAlpha = Math.min(1, alpha * 0.15)
        ctx.lineWidth   = bloomW * 0.44
        ctx.strokeStyle = `rgb(${rb.glow[0]},${rb.glow[1]},${rb.glow[2]})`
        ctx.stroke()

        // Layer 3 — inner luminous cyan band
        ctx.globalAlpha = Math.min(1, alpha * 0.27)
        ctx.lineWidth   = bloomW * 0.19
        ctx.strokeStyle = `rgb(${rb.glow[0]},${rb.glow[1]},${rb.glow[2]})`
        ctx.stroke()

        // Layer 4 — soft translucent core ribbon
        ctx.globalAlpha = Math.min(1, alpha * 0.34)
        ctx.lineWidth   = coreW * 1.5
        ctx.strokeStyle = `rgb(${rb.core[0]},${rb.core[1]},${rb.core[2]})`
        ctx.stroke()

        // Layer 5 — delicate inner cyan-white thread
        ctx.globalAlpha = Math.min(1, alpha * 0.28)
        ctx.lineWidth   = coreW * 0.6
        ctx.strokeStyle = 'rgb(214, 242, 255)'
        ctx.stroke()

        // ── Seamless gradient-stroked curved energy surge along ribbon ────
        if (rb.hasCrest) {
          const centerTheta = rawT * rb.speed + ri * 1.9
          const halfSpan = CREST_SPAN * 0.5
          const tStart = centerTheta - halfSpan
          const tEnd   = centerTheta + halfSpan
          const pStart = evalRibbonPoint(tStart, ex, ey, ea, eb, cosT, sinT, wavePhase)
          const pEnd   = evalRibbonPoint(tEnd,   ex, ey, ea, eb, cosT, sinT, wavePhase)

          // Build one single continuous subpath (no segmented joints!)
          ctx.beginPath()
          ctx.moveTo(pStart.x, pStart.y)
          for (let s = 1; s <= CREST_STEPS; s++) {
            const p = evalRibbonPoint(
              tStart + (s / CREST_STEPS) * CREST_SPAN,
              ex, ey, ea, eb, cosT, sinT, wavePhase,
            )
            ctx.lineTo(p.x, p.y)
          }

          // Pass A: wide cyan energy surge along arc chord gradient
          const haloGrad = ctx.createLinearGradient(pStart.x, pStart.y, pEnd.x, pEnd.y)
          haloGrad.addColorStop(0,    `rgba(${rb.glow[0]},${rb.glow[1]},${rb.glow[2]},0)`)
          haloGrad.addColorStop(0.25, `rgba(${rb.glow[0]},${rb.glow[1]},${rb.glow[2]},0.22)`)
          haloGrad.addColorStop(0.5,  `rgba(${rb.glow[0]},${rb.glow[1]},${rb.glow[2]},0.45)`)
          haloGrad.addColorStop(0.75, `rgba(${rb.glow[0]},${rb.glow[1]},${rb.glow[2]},0.22)`)
          haloGrad.addColorStop(1,    `rgba(${rb.glow[0]},${rb.glow[1]},${rb.glow[2]},0)`)
          ctx.globalAlpha = Math.min(1, alpha)
          ctx.lineWidth   = Math.max(1.5, bloomW * 0.36)
          ctx.strokeStyle = haloGrad
          ctx.stroke()

          // Pass B: bright icy-white core wave
          const coreSpan = CREST_SPAN * 0.72
          const cStartT = centerTheta - coreSpan * 0.5
          const cEndT   = centerTheta + coreSpan * 0.5
          const cStart = evalRibbonPoint(cStartT, ex, ey, ea, eb, cosT, sinT, wavePhase)
          const cEnd   = evalRibbonPoint(cEndT,   ex, ey, ea, eb, cosT, sinT, wavePhase)

          ctx.beginPath()
          ctx.moveTo(cStart.x, cStart.y)
          for (let s = 1; s <= CREST_STEPS; s++) {
            const p = evalRibbonPoint(
              cStartT + (s / CREST_STEPS) * coreSpan,
              ex, ey, ea, eb, cosT, sinT, wavePhase,
            )
            ctx.lineTo(p.x, p.y)
          }
          const coreGrad = ctx.createLinearGradient(cStart.x, cStart.y, cEnd.x, cEnd.y)
          coreGrad.addColorStop(0,    'rgba(224,246,255,0)')
          coreGrad.addColorStop(0.22, 'rgba(210,242,255,0.42)')
          coreGrad.addColorStop(0.5,  'rgba(240,252,255,0.88)')
          coreGrad.addColorStop(0.78, 'rgba(210,242,255,0.42)')
          coreGrad.addColorStop(1,    'rgba(224,246,255,0)')
          ctx.globalAlpha = Math.min(1, alpha)
          ctx.lineWidth   = Math.max(1, coreW * 1.15)
          ctx.strokeStyle = coreGrad
          ctx.stroke()
        }

        ctx.globalCompositeOperation = 'source-over'
        ctx.globalAlpha = 1
      })

      ctx.restore() // end global drift transform

      // ── Subtle outer session progress trace (only once timer starts) ──────
      const pg = progressRef.current
      if (pg > 0) {
        const arcR = C * 0.915
        ctx.save()
        ctx.translate(C, C)
        ctx.rotate(-Math.PI / 2)
        ctx.setLineDash([])
        ctx.lineCap = 'round'

        ctx.strokeStyle = 'rgba(56,189,248,0.09)'
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.arc(0, 0, arcR, 0, Math.PI * 2)
        ctx.stroke()

        ctx.strokeStyle = `rgba(56,189,248,${0.65 + 0.25 * Math.sin(rawT * 2.0)})`
        ctx.lineWidth = 2.2
        ctx.beginPath()
        ctx.arc(0, 0, arcR, 0, Math.PI * 2 * pg)
        ctx.stroke()

        if (pg > 0.01) {
          const ta = Math.PI * 2 * pg
          const tx = arcR * Math.cos(ta)
          const ty = arcR * Math.sin(ta)
          const tipR = 8 * scale
          ctx.globalCompositeOperation = 'lighter'
          ctx.globalAlpha = 0.85
          const tg = ctx.createRadialGradient(tx, ty, 0, tx, ty, tipR)
          tg.addColorStop(0, 'rgba(186,230,253,0.95)')
          tg.addColorStop(1, 'rgba(56,189,248,0)')
          ctx.fillStyle = tg
          ctx.beginPath()
          ctx.arc(tx, ty, tipR, 0, Math.PI * 2)
          ctx.fill()
          ctx.globalCompositeOperation = 'source-over'
          ctx.globalAlpha = 1
        }
        ctx.restore()
      }

      rafRef.current = requestAnimationFrame(draw)
    }

    rafRef.current = requestAnimationFrame(draw)
    return () => { if (rafRef.current !== null) cancelAnimationFrame(rafRef.current) }
  }, [size])

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="pointer-events-none select-none block"
      aria-hidden="true"
    />
  )
}


// ─── Main Page ───────────────────────────────────────────────────────────────

export default function FocusPage() {
  const { assignments, subjects, recordFocusSession, pushToast } = useDuezy()
  const prefersReduced = useReducedMotion()
  const [studioMode, setStudioMode] = useState<'focus' | 'break'>('focus')

  const pendingTasks = useMemo(
    () => assignments.filter((a) => !a.archived && a.status !== 'completed'),
    [assignments],
  )

  const [selectedTaskIndex, setSelectedTaskIndex] = useState(0)
  const [focusMinutes, setFocusMinutes] = useState(50)
  const [customInput, setCustomInput] = useState('')
  const [activeStepIndex, setActiveStepIndex] = useState(0)
  const [planOpen, setPlanOpen] = useState(true)

  const sessionPlan = useMemo(
    () => [
      { id: 'step-1', label: 'Focus',       mode: 'focus' as const, minutes: focusMinutes },
      { id: 'step-2', label: 'Short Break', mode: 'break' as const, minutes: 10          },
      { id: 'step-3', label: 'Focus',       mode: 'focus' as const, minutes: focusMinutes },
    ],
    [focusMinutes],
  )

  const currentStep   = sessionPlan[activeStepIndex] ?? sessionPlan[0]
  const totalSeconds  = currentStep.minutes * 60
  const [remaining, setRemaining] = useState(totalSeconds)
  const [running, setRunning]     = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const currentTask    = pendingTasks[selectedTaskIndex % Math.max(1, pendingTasks.length)]
  const currentSubject = currentTask
    ? subjects.find((s) => s.id === currentTask.subjectId)
    : undefined

  const applyFocusMinutes = (mins: number) => {
    const clamped = Math.max(1, Math.min(180, Math.round(mins)))
    setRunning(false)
    setFocusMinutes(clamped)
    if (sessionPlan[activeStepIndex]?.mode === 'focus') {
      setRemaining(clamped * 60)
    } else {
      setActiveStepIndex(0)
      setRemaining(clamped * 60)
    }
  }

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = Number(customInput)
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 180) {
      pushToast({ title: 'Enter 1–180 minutes', description: 'Custom focus duration must be between 1 and 180 min.', tone: 'rose' })
      return
    }
    applyFocusMinutes(parsed)
    setCustomInput('')
  }

  const selectStep = (index: number) => {
    setRunning(false)
    setActiveStepIndex(index)
    setRemaining(sessionPlan[index].minutes * 60)
  }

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
          recordFocusSession({
            assignmentId: currentTask?.id,
            subjectId: currentTask?.subjectId,
            durationMinutes: currentStep.minutes,
            mode: currentStep.mode,
          })
          const nextIdx = (activeStepIndex + 1) % sessionPlan.length
          setActiveStepIndex(nextIdx)
          return sessionPlan[nextIdx].minutes * 60
        }
        return prev - 1
      })
    }, 1000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [running, activeStepIndex, currentStep, currentTask, recordFocusSession, sessionPlan])

  const handleReset = () => { setRunning(false); setRemaining(totalSeconds) }

  const handleStop = () => {
    setRunning(false)
    if (remaining < totalSeconds) {
      const elapsedMinutes = Math.max(1, Math.round((totalSeconds - remaining) / 60))
      recordFocusSession({ assignmentId: currentTask?.id, subjectId: currentTask?.subjectId, durationMinutes: elapsedMinutes, mode: currentStep.mode })
    } else {
      pushToast({ title: 'Session reset', description: 'Ready when you are.', tone: 'lavender' })
    }
    setRemaining(totalSeconds)
  }

  const cycleTask = () => {
    if (pendingTasks.length <= 1) return
    setSelectedTaskIndex((prev) => (prev + 1) % pendingTasks.length)
  }

  // Progress 0–1 for the arc overlay
  const progress = totalSeconds > 0 ? Math.min(1, Math.max(0, 1 - remaining / totalSeconds)) : 0

  // Measure center column + viewport so the ring scales cleanly across
  // ultra-narrow mobile, standard phones, tablets, laptops, and large desktops
  const centerColRef = useRef<HTMLDivElement>(null)
  const [ringSize, setRingSize] = useState<number>(() => {
    if (typeof window === 'undefined') return 380
    const vw = window.innerWidth
    const vh = window.innerHeight
    if (vw >= 1024) {
      return Math.round(Math.max(320, Math.min(410, vw * 0.34, vh * 0.48)))
    }
    const minDim = vh < 520 ? 228 : 256
    return Math.round(Math.max(minDim, Math.min(352, vw - 44, vh * 0.44)))
  })

  useEffect(() => {
    const updateSize = () => {
      const vw = window.innerWidth
      const vh = window.innerHeight
      const colW = centerColRef.current?.clientWidth ?? 0

      if (vw >= 1024) {
        const byWidth = colW > 0 ? colW - 16 : 410
        const byHeight = Math.round(vh * 0.48)
        setRingSize(Math.round(Math.max(315, Math.min(410, byWidth, byHeight))))
      } else {
        const byWidth = colW > 0 ? colW - 12 : vw - 44
        const byHeight = vh < 520 ? Math.round(vh * 0.56) : Math.round(vh * 0.43)
        const minSize = vh < 520 ? 228 : 256
        setRingSize(Math.round(Math.max(minSize, Math.min(352, byWidth, byHeight))))
      }
    }

    updateSize()
    const ro = typeof ResizeObserver !== 'undefined' && centerColRef.current
      ? new ResizeObserver(updateSize)
      : null
    if (ro && centerColRef.current) ro.observe(centerColRef.current)
    window.addEventListener('resize', updateSize)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', updateSize)
    }
  }, [])

  const isCompactRing = ringSize < 285
  const isMediumRing  = ringSize >= 285 && ringSize < 355

  const switchStudioMode = (mode: 'focus' | 'break') => {
    if (mode === studioMode) return
    if (mode === 'break') {
      // Pause active focus countdown when stepping into Break Studio
      setRunning(false)
    }
    setStudioMode(mode)
  }

  return (
    <div className="min-h-[calc(100vh-11rem)] flex flex-col justify-start lg:justify-center pt-1 pb-6 sm:py-4 gap-5 sm:gap-6">
      {/* Studio Mode Switcher: Focus | Break */}
      <div className="flex justify-center">
        <div className="inline-flex items-center p-1 rounded-full duezy-glass">
          {(['focus', 'break'] as const).map((mode) => {
            const active = studioMode === mode
            return (
              <button
                key={mode}
                type="button"
                onClick={() => switchStudioMode(mode)}
                className={`relative px-5 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${
                  active ? 'text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="studio-mode-pill"
                    transition={
                      prefersReduced
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 380, damping: 30 }
                    }
                    className={`absolute inset-0 rounded-full ${
                      mode === 'break'
                        ? 'bg-sky-500/30 border border-sky-400/40 shadow-[0_0_18px_rgba(56,189,248,0.3)]'
                        : 'bg-blue-600 shadow-[0_0_18px_rgba(37,99,235,0.5)]'
                    }`}
                  />
                )}
                <span className="relative z-10">{mode === 'focus' ? 'Focus' : 'Break'}</span>
              </button>
            )
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {studioMode === 'break' ? (
          <BreakStudio
            key="break-studio"
            onReturnToFocus={() => switchStudioMode('focus')}
          />
        ) : (
          <motion.div
            key="focus-studio"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)_minmax(0,1.75fr)] gap-y-7 sm:gap-y-9 lg:gap-x-8 lg:gap-y-5 items-center"
          >

        {/* ── Header: Title & Subtitle ────────────────────────────────── */}
        <motion.div
          initial={prefersReduced ? undefined : { opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="order-1 lg:order-none lg:col-span-3 lg:col-start-1 lg:row-start-1 lg:self-end space-y-1.5 text-center lg:text-left"
        >
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-white">
            Focus Mode
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">Distraction-free study sessions.</p>
        </motion.div>

        {/* ── Center: Living Focus Ring + Timer + Controls ──────────────── */}
        <motion.div
          ref={centerColRef}
          initial={prefersReduced ? undefined : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="order-2 lg:order-none lg:col-span-5 lg:col-start-4 lg:row-start-1 lg:row-span-2 lg:self-center w-full flex flex-col items-center justify-center gap-6 sm:gap-7"
        >
          {/* Ring + Timer stack */}
          <div
            className="relative flex items-center justify-center shrink-0"
            style={{ width: ringSize, height: ringSize }}
          >
            {/* Canvas ring — always animated, behind everything */}
            <div className="absolute inset-0 flex items-center justify-center">
              {!prefersReduced ? (
                <FocusRing size={ringSize} paused={!running} progress={progress} />
              ) : (
                // Reduced-motion fallback: static intertwined ellipses framing open center
                <svg viewBox="0 0 380 380" width={ringSize} height={ringSize} fill="none" aria-hidden="true">
                  <ellipse cx="194" cy="187" rx="154" ry="133" transform="rotate(-25 194 187)" stroke="rgba(56,189,248,0.45)" strokeWidth="3" />
                  <ellipse cx="186" cy="193" rx="156" ry="129" transform="rotate(20 186 193)" stroke="rgba(96,165,250,0.4)" strokeWidth="2.5" />
                  <circle cx="190" cy="190" r="172" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 172}
                    strokeDashoffset={2 * Math.PI * 172 * (1 - progress)}
                    transform="rotate(-90 190 190)"
                    style={{ transition: 'stroke-dashoffset 0.9s ease-out', filter: 'drop-shadow(0 0 8px rgba(56,189,248,0.75))' }}
                  />
                </svg>
              )}
            </div>

            {/* Timer readout — safely inset inside the hollow center of the ring */}
            <div className="relative z-10 flex flex-col items-center justify-center text-center select-none pointer-events-none max-w-[58%]">
              <GraduationCap
                className={`${isCompactRing ? 'w-4 h-4 mb-1' : isMediumRing ? 'w-[18px] h-[18px] mb-1' : 'w-5 h-5 mb-1.5'} text-sky-400`}
              />
              <span
                className={`${isCompactRing ? 'text-[11px]' : 'text-xs'} font-medium text-slate-300 tracking-wide leading-none`}
              >
                {currentStep.mode === 'focus' ? 'Study' : 'Break'}
              </span>
              <span
                className={`${
                  isCompactRing
                    ? 'text-[2rem] my-1'
                    : isMediumRing
                      ? 'text-[2.5rem] my-1.5'
                      : 'text-[3.15rem] my-2'
                } font-semibold tracking-tight text-white tabular-nums leading-none drop-shadow-[0_2px_18px_rgba(3,6,13,0.9)]`}
              >
                {formatTime(remaining)}
              </span>
              <span
                className={`${isCompactRing ? 'text-[11px]' : 'text-xs'} text-slate-400 leading-none`}
              >
                {currentStep.mode === 'focus' ? 'Focus Session' : 'Short Break'}
              </span>

              {/* Fixed-height slot prevents vertical timer shift when pausing */}
              <div className="h-4 mt-1 flex items-center justify-center">
                {!running && remaining < totalSeconds && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0.55, 1, 0.55] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="text-[10px] text-sky-400/75 tracking-widest uppercase leading-none"
                  >
                    Paused
                  </motion.span>
                )}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-5">
            <button
              type="button" onClick={handleReset} aria-label="Reset timer"
              className="w-11 h-11 rounded-full duezy-glass flex items-center justify-center text-slate-300 hover:text-white hover:border-sky-400/40 transition-all active:scale-95"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              aria-label={running ? 'Pause session' : 'Start session'}
              className="w-14 h-14 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 text-white flex items-center justify-center shadow-[0_0_32px_rgba(59,130,246,0.75)] hover:shadow-[0_0_40px_rgba(56,189,248,0.9)] hover:scale-105 transition-all active:scale-95"
            >
              {running ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-0.5" />}
            </button>

            <button
              type="button" onClick={handleStop} aria-label="End session"
              className="w-11 h-11 rounded-full duezy-glass flex items-center justify-center text-slate-300 hover:text-white hover:border-sky-400/40 transition-all active:scale-95"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          </div>
        </motion.div>

        {/* ── Duration Selector Card ──────────────────────────────────── */}
        <motion.div
          initial={prefersReduced ? undefined : { opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.04 }}
          className="order-3 lg:order-none lg:col-span-3 lg:col-start-1 lg:row-start-2 lg:self-start w-full max-w-md mx-auto lg:max-w-none"
        >
          <div className="duezy-glass rounded-2xl p-4 space-y-3 text-left">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">Focus Duration</span>
              <span className="text-[11px] text-sky-400 tabular-nums">{focusMinutes} min</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {PRESET_MINUTES.map((mins) => {
                const active = focusMinutes === mins && currentStep.mode === 'focus'
                return (
                  <button
                    key={mins}
                    type="button"
                    disabled={running}
                    onClick={() => applyFocusMinutes(mins)}
                    className={`py-1.5 rounded-xl text-xs font-medium transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                      active
                        ? 'bg-blue-600 text-white shadow-[0_0_16px_rgba(37,99,235,0.55)]'
                        : 'bg-white/[0.04] text-slate-300 hover:bg-blue-500/15 hover:text-white border border-blue-500/10'
                    }`}
                  >
                    {mins}m
                  </button>
                )
              })}
            </div>

            <form onSubmit={handleCustomSubmit} className="flex items-center gap-1.5 pt-0.5">
              <input
                type="number" min={1} max={180} disabled={running}
                value={customInput} onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Custom (min)" aria-label="Custom focus duration in minutes"
                className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-[#070D19]/90 border border-blue-500/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400/60 disabled:opacity-45"
              />
              <button
                type="submit" disabled={running || !customInput.trim()}
                className="px-3 py-1.5 rounded-xl bg-blue-500/20 hover:bg-blue-500/35 border border-blue-400/25 text-xs font-medium text-sky-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Set
              </button>
            </form>
          </div>
        </motion.div>

        {/* ── Right: Current Task + Session Plan ───────────────────────── */}
        <motion.div
          initial={prefersReduced ? undefined : { opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="order-4 lg:order-none lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:row-span-2 lg:self-center w-full max-w-md mx-auto lg:max-w-none space-y-5 sm:space-y-4"
        >
          {/* Current Task */}
          <div
            onClick={cycleTask}
            role="button" tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && cycleTask()}
            className="duezy-glass animate-float-a rounded-2xl p-5 cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold text-slate-300">Current Task</h2>
              {pendingTasks.length > 1 && (
                <span className="text-[11px] text-sky-400 opacity-80 group-hover:opacity-100">Switch task</span>
              )}
            </div>
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-400/20 flex items-center justify-center text-sky-400 shrink-0">
                <Code2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {currentTask ? currentTask.title : 'Deep Study Session'}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {currentSubject ? currentSubject.code || currentSubject.name : 'General Focus'}
                </p>
              </div>
            </div>
          </div>

          {/* Session Plan */}
          <div className="duezy-glass animate-float-b rounded-2xl p-5">
            <button
              type="button"
              onClick={() => setPlanOpen((o) => !o)}
              className="w-full flex items-center justify-between text-left"
            >
              <h2 className="text-xs font-semibold text-slate-300">Session Plan</h2>
              <ChevronUp className={`w-4 h-4 text-slate-400 transition-transform ${planOpen ? '' : 'rotate-180'}`} />
            </button>

            {planOpen && (
              <div className="mt-4 space-y-3">
                {sessionPlan.map((step, idx) => {
                  const active = idx === activeStepIndex
                  return (
                    <button
                      key={step.id} type="button"
                      onClick={() => selectStep(idx)}
                      className="w-full flex items-center justify-between text-xs py-1 group"
                    >
                      <span className="flex items-center gap-2.5">
                        <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-colors ${
                          active ? 'border-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.7)]' : 'border-slate-600 group-hover:border-slate-400'
                        }`}>
                          {active && <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />}
                        </span>
                        <span className={`font-medium transition-colors ${active ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`}>
                          {step.label}
                        </span>
                      </span>
                      <span className="text-slate-400 tabular-nums">– {step.minutes} min</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </motion.div>

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
