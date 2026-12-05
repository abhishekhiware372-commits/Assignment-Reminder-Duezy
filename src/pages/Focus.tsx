import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ChevronUp,
  Code2,
  GraduationCap,
  NotebookPen,
  Pause,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react'
import { useDuezy } from '../context/DuezyContext'
import { useAuth } from '../context/AuthContext'
import { BreakStudio } from '../components/focus/BreakStudio'
import { Modal } from '../components/ui/Modal'
import { usePersistentCountdown } from '../hooks/usePersistentCountdown'
import { formatShortDate } from '../utils/date'

const PRESET_MINUTES = [15, 25, 30, 45, 60, 90]

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0')
  const s = Math.floor(seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

function formatSessionDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date unavailable'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

interface FocusPreferences {
  focusMinutes: number
  activeStepIndex: number
  selectedTaskIndex: number
  selectedTaskId?: string | null
}

function readFocusPreferences(userId: string): FocusPreferences {
  const defaults = { focusMinutes: 50, activeStepIndex: 0, selectedTaskIndex: 0 }
  try {
    const stored = localStorage.getItem(`duezy-focus-preferences-v2-${userId}`)
    if (!stored) return defaults
    const parsed = JSON.parse(stored) as Partial<FocusPreferences>
    return {
      focusMinutes: typeof parsed.focusMinutes === 'number' && parsed.focusMinutes >= 1 && parsed.focusMinutes <= 180
        ? Math.round(parsed.focusMinutes)
        : defaults.focusMinutes,
      activeStepIndex: typeof parsed.activeStepIndex === 'number' && parsed.activeStepIndex >= 0 && parsed.activeStepIndex <= 2
        ? Math.floor(parsed.activeStepIndex)
        : defaults.activeStepIndex,
      selectedTaskIndex: typeof parsed.selectedTaskIndex === 'number' && parsed.selectedTaskIndex >= -1
        ? Math.floor(parsed.selectedTaskIndex)
        : defaults.selectedTaskIndex,
      selectedTaskId: typeof parsed.selectedTaskId === 'string' || parsed.selectedTaskId === null
        ? parsed.selectedTaskId
        : undefined,
    }
  } catch {
    return defaults
  }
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
  isDark: boolean
}

type RgbTuple = [number, number, number]

function lerpRgb(a: RgbTuple, b: RgbTuple, t: number): RgbTuple {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ]
}

// Light Mode — Pearl Lavender (#B8A8D9, #C9B6F0, #FFFFFF, #E8DDF8, #DCD0F0)
const LIGHT_RING_PALETTE = {
  outer: [220, 208, 240] as RgbTuple,     // #DCD0F0
  secondary: [232, 221, 248] as RgbTuple, // #E8DDF8
  glow: [201, 182, 240] as RgbTuple,      // #C9B6F0
  main: [184, 168, 217] as RgbTuple,      // #B8A8D9
  core: [152, 132, 198] as RgbTuple,      // Rich pearl-lavender depth on #F5F2EC
  trail: [255, 255, 255] as RgbTuple,     // #FFFFFF
}

// Dark Mode — Violet Aurora (#A78BFA, #8B5CF6, #F3E8FF, #C084FC, #6D28D9)
const DARK_RING_PALETTE = {
  outer: [109, 40, 217] as RgbTuple,      // #6D28D9
  secondary: [192, 132, 252] as RgbTuple, // #C084FC
  glow: [139, 92, 246] as RgbTuple,       // #8B5CF6
  main: [167, 139, 250] as RgbTuple,      // #A78BFA
  core: [167, 139, 250] as RgbTuple,      // #A78BFA
  trail: [243, 232, 255] as RgbTuple,     // #F3E8FF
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
  // Theme tone mix weight across ribbon layers
  toneMix: number
  // Base widths (scaled smoothly against 380px reference size)
  bloomW: number; coreW: number
  baseAlpha: number
}

const RIBBONS: Ribbon[] = [
  // ① Primary luminous lavender/violet ribbon — smooth CW rotation
  {
    a: 0.81, b: 0.70, tilt: -0.44, tiltSpeed: 0.22,
    cx: 0.02, cy: -0.014,
    tiltDrift: 0.07, tiltFreq: 0.24,
    aAmp: 0.018, bAmp: 0.018, aFreq: 0.28, bFreq: 0.34,
    waveSpeed: 0.95, speed: 0.96, hasCrest: true,
    toneMix: 0.0,
    bloomW: 32, coreW: 2.7, baseAlpha: 0.96,
  },
  // ② Intertwined soft violet ribbon — counter-rotating CCW
  {
    a: 0.825, b: 0.68, tilt: 0.35, tiltSpeed: -0.17,
    cx: -0.02, cy: 0.015,
    tiltDrift: 0.08, tiltFreq: 0.21,
    aAmp: 0.016, bAmp: 0.020, aFreq: 0.32, bFreq: 0.26,
    waveSpeed: -0.82, speed: -0.78, hasCrest: true,
    toneMix: 0.55,
    bloomW: 34, coreW: 2.5, baseAlpha: 0.92,
  },
  // ③ Diagonal pearl-lavender weave — faster CW rotation
  {
    a: 0.785, b: 0.72, tilt: -0.98, tiltSpeed: 0.28,
    cx: 0.012, cy: 0.018,
    tiltDrift: 0.08, tiltFreq: 0.27,
    aAmp: 0.018, bAmp: 0.016, aFreq: 0.24, bFreq: 0.38,
    waveSpeed: 1.15, speed: 1.18, hasCrest: true,
    toneMix: 0.35,
    bloomW: 26, coreW: 2.1, baseAlpha: 0.86,
  },
  // ④ Sweeping outer trace — reverse CCW rotation
  {
    a: 0.85, b: 0.67, tilt: 0.80, tiltSpeed: -0.13,
    cx: -0.014, cy: -0.014,
    tiltDrift: 0.05, tiltFreq: 0.18,
    aAmp: 0.012, bAmp: 0.014, aFreq: 0.36, bFreq: 0.22,
    waveSpeed: -0.68, speed: -0.64, hasCrest: true,
    toneMix: 0.85,
    bloomW: 20, coreW: 1.4, baseAlpha: 0.64,
  },
  // ⑤ Inner silk filament — CW flow with luminous crest
  {
    a: 0.755, b: 0.705, tilt: 0.12, tiltSpeed: 0.19,
    cx: 0.008, cy: 0.01,
    tiltDrift: 0.09, tiltFreq: 0.29,
    aAmp: 0.016, bAmp: 0.016, aFreq: 0.30, bFreq: 0.40,
    waveSpeed: 0.78, speed: 0.84, hasCrest: true,
    toneMix: 0.2,
    bloomW: 14, coreW: 1.0, baseAlpha: 0.54,
  },
  // ⑥ Delicate outer hairline trail — slow CCW rotation
  {
    a: 0.86, b: 0.66, tilt: -0.21, tiltSpeed: -0.10,
    cx: 0.014, cy: 0.006,
    tiltDrift: 0.06, tiltFreq: 0.22,
    aAmp: 0.010, bAmp: 0.012, aFreq: 0.26, bFreq: 0.31,
    waveSpeed: -0.60, speed: -0.54, hasCrest: false,
    toneMix: 0.7,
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

function FocusRing({ size, paused, progress, isDark }: FocusRingProps) {
  const canvasRef    = useRef<HTMLCanvasElement>(null)
  const rafRef       = useRef<number | null>(null)
  const lastNowRef   = useRef<number | null>(null)
  const animTimeRef  = useRef<number>(0)
  const speedScaleRef = useRef<number>(paused ? 0.58 : 1.0)
  const pauseFadeRef = useRef<number>(paused ? 0.82 : 1.0)
  const darkBlendRef = useRef<number>(isDark ? 1 : 0)
  const pausedRef    = useRef(paused)
  const progressRef  = useRef(progress)
  const isDarkRef    = useRef(isDark)
  const ptsRef       = useRef<Float32Array>(new Float32Array((STEPS + 1) * 2))

  useEffect(() => { pausedRef.current   = paused   }, [paused])
  useEffect(() => { progressRef.current = progress }, [progress])
  useEffect(() => { isDarkRef.current   = isDark   }, [isDark])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const isMobile = window.matchMedia('(max-width: 639px)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 2)
    canvas.width  = size * dpr
    canvas.height = size * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const C = size / 2
    const scale = size / 380
    const coreScale = Math.max(0.75, scale)
    const pts = ptsRef.current

    lastNowRef.current = performance.now()

    let lastDrawAt = 0
    const draw = (now: number) => {
      const frameInterval = window.innerWidth < 640
        ? pausedRef.current ? 1000 / 18 : 1000 / 30
        : 0
      if (frameInterval > 0 && now - lastDrawAt < frameInterval) {
        rafRef.current = requestAnimationFrame(draw)
        return
      }
      lastDrawAt = now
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

      const targetDark = isDarkRef.current ? 1 : 0
      darkBlendRef.current += (targetDark - darkBlendRef.current) * 0.06
      const darkT = darkBlendRef.current

      const outerRgb     = lerpRgb(LIGHT_RING_PALETTE.outer, DARK_RING_PALETTE.outer, darkT)
      const secondaryRgb = lerpRgb(LIGHT_RING_PALETTE.secondary, DARK_RING_PALETTE.secondary, darkT)
      const glowRgb      = lerpRgb(LIGHT_RING_PALETTE.glow, DARK_RING_PALETTE.glow, darkT)
      const mainRgb      = lerpRgb(LIGHT_RING_PALETTE.main, DARK_RING_PALETTE.main, darkT)
      const coreRgb      = lerpRgb(LIGHT_RING_PALETTE.core, DARK_RING_PALETTE.core, darkT)
      const trailRgb     = lerpRgb(LIGHT_RING_PALETTE.trail, DARK_RING_PALETTE.trail, darkT)

      ctx.clearRect(0, 0, size, size)

      // ── Ring-shaped ambient glow (Pearl Lavender in light, Violet Aurora in dark) ─
      const ambP = 0.52 + 0.16 * Math.sin(rawT * 0.9)
      const auraBoost = 1 + (1 - darkT) * 0.45
      const aura = ctx.createRadialGradient(C, C, C * 0.18, C, C, C * 0.96)
      aura.addColorStop(0,    `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`)
      aura.addColorStop(0.32, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, ${ambP * 0.05 * auraBoost * globalFade})`)
      aura.addColorStop(0.56, `rgba(${glowRgb[0]}, ${glowRgb[1]}, ${glowRgb[2]}, ${ambP * 0.18 * auraBoost * globalFade})`)
      aura.addColorStop(0.72, `rgba(${mainRgb[0]}, ${mainRgb[1]}, ${mainRgb[2]}, ${ambP * 0.22 * auraBoost * globalFade})`)
      aura.addColorStop(0.86, `rgba(${secondaryRgb[0]}, ${secondaryRgb[1]}, ${secondaryRgb[2]}, ${ambP * 0.12 * auraBoost * globalFade})`)
      aura.addColorStop(1,    `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`)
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

      // ── Draw ribbons with theme-calibrated blending ────────────────────────
      const baseComposite: GlobalCompositeOperation = darkT >= 0.45 ? 'lighter' : 'source-over'
      const highlightComposite: GlobalCompositeOperation = darkT >= 0.45 ? 'lighter' : 'screen'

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

        const rOuter = lerpRgb(outerRgb, secondaryRgb, rb.toneMix)
        const rGlow  = lerpRgb(glowRgb, secondaryRgb, rb.toneMix * 0.6)
        const rMain  = lerpRgb(mainRgb, glowRgb, rb.toneMix * 0.5)
        const rCore  = lerpRgb(coreRgb, mainRgb, rb.toneMix * 0.45)

        ctx.beginPath()
        ctx.moveTo(pts[0], pts[1])
        for (let i = 1; i <= STEPS; i++) ctx.lineTo(pts[i * 2], pts[i * 2 + 1])
        ctx.closePath()
        ctx.lineCap  = 'round'
        ctx.lineJoin = 'round'
        ctx.setLineDash([])

        ctx.globalCompositeOperation = baseComposite

        // Layer 1 — wide outer ambient glow
        ctx.globalAlpha = Math.min(1, alpha * (0.07 + (1 - darkT) * 0.08))
        ctx.lineWidth   = bloomW
        ctx.strokeStyle = `rgb(${rOuter[0]},${rOuter[1]},${rOuter[2]})`
        ctx.stroke()

        // Layer 2 — mid primary/secondary glow
        ctx.globalAlpha = Math.min(1, alpha * (0.15 + (1 - darkT) * 0.10))
        ctx.lineWidth   = bloomW * 0.44
        ctx.strokeStyle = `rgb(${rGlow[0]},${rGlow[1]},${rGlow[2]})`
        ctx.stroke()

        // Layer 3 — inner luminous band
        ctx.globalAlpha = Math.min(1, alpha * (0.27 + (1 - darkT) * 0.14))
        ctx.lineWidth   = bloomW * 0.19
        ctx.strokeStyle = `rgb(${rMain[0]},${rMain[1]},${rMain[2]})`
        ctx.stroke()

        // Layer 4 — soft translucent core ribbon
        ctx.globalAlpha = Math.min(1, alpha * (0.34 + (1 - darkT) * 0.24))
        ctx.lineWidth   = coreW * 1.5
        ctx.strokeStyle = `rgb(${rCore[0]},${rCore[1]},${rCore[2]})`
        ctx.stroke()

        // Layer 5 — delicate inner white / icy-lavender thread
        ctx.globalCompositeOperation = highlightComposite
        ctx.globalAlpha = Math.min(1, alpha * (0.28 + (1 - darkT) * 0.18))
        ctx.lineWidth   = coreW * 0.6
        ctx.strokeStyle = `rgb(${trailRgb[0]},${trailRgb[1]},${trailRgb[2]})`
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

          // Pass A: wide pearl-lavender / violet aurora energy surge along arc chord gradient
          ctx.globalCompositeOperation = baseComposite
          const haloGrad = ctx.createLinearGradient(pStart.x, pStart.y, pEnd.x, pEnd.y)
          haloGrad.addColorStop(0,    `rgba(${rGlow[0]},${rGlow[1]},${rGlow[2]},0)`)
          haloGrad.addColorStop(0.25, `rgba(${rGlow[0]},${rGlow[1]},${rGlow[2]},0.24)`)
          haloGrad.addColorStop(0.5,  `rgba(${rCore[0]},${rCore[1]},${rCore[2]},0.48)`)
          haloGrad.addColorStop(0.75, `rgba(${rGlow[0]},${rGlow[1]},${rGlow[2]},0.24)`)
          haloGrad.addColorStop(1,    `rgba(${rGlow[0]},${rGlow[1]},${rGlow[2]},0)`)
          ctx.globalAlpha = Math.min(1, alpha)
          ctx.lineWidth   = Math.max(1.5, bloomW * 0.36)
          ctx.strokeStyle = haloGrad
          ctx.stroke()

          // Pass B: bright white / icy-lavender core wave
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
          ctx.globalCompositeOperation = highlightComposite
          const coreGrad = ctx.createLinearGradient(cStart.x, cStart.y, cEnd.x, cEnd.y)
          coreGrad.addColorStop(0,    `rgba(${trailRgb[0]},${trailRgb[1]},${trailRgb[2]},0)`)
          coreGrad.addColorStop(0.22, `rgba(${trailRgb[0]},${trailRgb[1]},${trailRgb[2]},0.46)`)
          coreGrad.addColorStop(0.5,  `rgba(${trailRgb[0]},${trailRgb[1]},${trailRgb[2]},0.92)`)
          coreGrad.addColorStop(0.78, `rgba(${trailRgb[0]},${trailRgb[1]},${trailRgb[2]},0.46)`)
          coreGrad.addColorStop(1,    `rgba(${trailRgb[0]},${trailRgb[1]},${trailRgb[2]},0)`)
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

        ctx.strokeStyle = `rgba(${coreRgb[0]},${coreRgb[1]},${coreRgb[2]},0.16)`
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.arc(0, 0, arcR, 0, Math.PI * 2)
        ctx.stroke()

        ctx.strokeStyle = `rgba(${coreRgb[0]},${coreRgb[1]},${coreRgb[2]},${0.68 + 0.24 * Math.sin(rawT * 2.0)})`
        ctx.lineWidth = 2.2
        ctx.beginPath()
        ctx.arc(0, 0, arcR, 0, Math.PI * 2 * pg)
        ctx.stroke()

        if (pg > 0.01) {
          const ta = Math.PI * 2 * pg
          const tx = arcR * Math.cos(ta)
          const ty = arcR * Math.sin(ta)
          const tipR = 8 * scale
          ctx.globalCompositeOperation = highlightComposite
          ctx.globalAlpha = 0.85
          const tg = ctx.createRadialGradient(tx, ty, 0, tx, ty, tipR)
          tg.addColorStop(0, `rgba(${trailRgb[0]},${trailRgb[1]},${trailRgb[2]},0.95)`)
          tg.addColorStop(1, `rgba(${glowRgb[0]},${glowRgb[1]},${glowRgb[2]},0)`)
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
  const { user } = useAuth()
  if (!user) return null
  return <FocusStudio key={user.id} userId={user.id} />
}

function FocusStudio({ userId }: { userId: string }) {
  const { assignments, subjects, focusSessions, preferences, loading, assignmentLoadError, focusSessionLoadError, recordFocusSession, pushToast } = useDuezy()
  const isDarkTheme = preferences.theme === 'dark'
  const prefersReduced = useReducedMotion()
  const [studioMode, setStudioMode] = useState<'focus' | 'break'>('focus')

  const pendingTasks = useMemo(
    () => assignments.filter((a) => !a.archived && a.status !== 'completed'),
    [assignments],
  )

  const [selectedTaskIndex, setSelectedTaskIndex] = useState(() => readFocusPreferences(userId).selectedTaskIndex)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null | undefined>(() => readFocusPreferences(userId).selectedTaskId)
  const [focusMinutes, setFocusMinutes] = useState(() => readFocusPreferences(userId).focusMinutes)
  const [customInput, setCustomInput] = useState('')
  const [activeStepIndex, setActiveStepIndex] = useState(() => readFocusPreferences(userId).activeStepIndex)
  const [planOpen, setPlanOpen] = useState(true)
  const [taskPickerOpen, setTaskPickerOpen] = useState(false)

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

  const currentTask = selectedTaskId !== undefined
    ? pendingTasks.find((task) => task.id === selectedTaskId)
    : selectedTaskIndex >= 0
      ? pendingTasks[selectedTaskIndex % Math.max(1, pendingTasks.length)]
      : undefined
  const currentSubject = currentTask
    ? subjects.find((s) => s.id === currentTask.subjectId)
    : undefined

  const countdown = usePersistentCountdown(
    `duezy-focus-timer-v2-${userId}`,
    totalSeconds,
    async (sessionId, savedSessionContext) => {
      const sessionContext = savedSessionContext ?? {
        assignmentId: currentTask?.id,
        subjectId: currentTask?.subjectId,
        durationMinutes: currentStep.minutes,
        mode: currentStep.mode,
      }
      await recordFocusSession({
        ...sessionContext,
        idempotencyKey: sessionId,
      })
      const nextIndex = (activeStepIndex + 1) % sessionPlan.length
      setActiveStepIndex(nextIndex)
      countdown.reset(sessionPlan[nextIndex].minutes * 60)
    },
    async (sessionId, session) => {
      await recordFocusSession({
        ...session,
        idempotencyKey: sessionId,
      })
    },
  )
  const remaining = countdown.remainingSeconds
  const running = countdown.running

  useEffect(() => {
    try {
      localStorage.setItem(`duezy-focus-preferences-v2-${userId}`, JSON.stringify({
        focusMinutes,
        activeStepIndex,
        selectedTaskIndex,
        selectedTaskId,
      }))
    } catch {
      // Timer state remains available in memory when browser storage is unavailable.
    }
  }, [focusMinutes, activeStepIndex, selectedTaskIndex, selectedTaskId, userId])

  const applyFocusMinutes = (mins: number) => {
    const clamped = Math.max(1, Math.min(180, Math.round(mins)))
    setFocusMinutes(clamped)
    if (sessionPlan[activeStepIndex]?.mode === 'focus') {
      countdown.reset(clamped * 60)
    } else {
      setActiveStepIndex(0)
      countdown.reset(clamped * 60)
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
    setActiveStepIndex(index)
    countdown.reset(sessionPlan[index].minutes * 60)
  }

  const handleReset = () => countdown.reset(totalSeconds)

  const handleStop = () => {
    const currentRemaining = countdown.getRemainingSeconds()
    if (currentRemaining < totalSeconds) {
      const elapsedMinutes = Math.max(1, Math.round((totalSeconds - currentRemaining) / 60))
      const sessionContext = countdown.getSessionContext() ?? {
        assignmentId: currentTask?.id,
        subjectId: currentTask?.subjectId,
        durationMinutes: totalSeconds / 60,
        mode: currentStep.mode,
      }
      void countdown.saveManualSession({
        ...sessionContext,
        durationMinutes: elapsedMinutes,
      }).catch(() => {
        // The hook retains the failed session and exposes an explicit retry action.
      })
    } else {
      pushToast({ title: 'Session reset', description: 'Ready when you are.', tone: 'lavender' })
    }
    countdown.reset(totalSeconds)
  }

  const selectTask = (taskId?: string) => {
    if (!taskId) {
      setSelectedTaskIndex(-1)
      setSelectedTaskId(null)
      setTaskPickerOpen(false)
      return
    }
    const nextIndex = pendingTasks.findIndex((task) => task.id === taskId)
    if (nextIndex < 0) return
    setSelectedTaskIndex(nextIndex)
    setSelectedTaskId(taskId)
    setTaskPickerOpen(false)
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
      if (countdown.running) countdown.toggle()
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
                  active
                    ? 'text-[var(--duezy-heading)] font-semibold'
                    : 'text-[var(--duezy-muted)] hover:text-[var(--duezy-heading)]'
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
                    className="absolute inset-0 rounded-full bg-[var(--duezy-accent-soft)] border border-[var(--duezy-accent)] shadow-sm"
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
            userId={userId}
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
                <FocusRing size={ringSize} paused={!running} progress={progress} isDark={isDarkTheme} />
              ) : (
                // Reduced-motion fallback: static intertwined ellipses framing open center
                <svg viewBox="0 0 380 380" width={ringSize} height={ringSize} fill="none" aria-hidden="true">
                  <ellipse
                    cx="194"
                    cy="187"
                    rx="154"
                    ry="133"
                    transform="rotate(-25 194 187)"
                    stroke={isDarkTheme ? 'rgba(167,139,250,0.48)' : 'rgba(184,168,217,0.65)'}
                    strokeWidth="3"
                  />
                  <ellipse
                    cx="186"
                    cy="193"
                    rx="156"
                    ry="129"
                    transform="rotate(20 186 193)"
                    stroke={isDarkTheme ? 'rgba(192,132,252,0.42)' : 'rgba(201,182,240,0.58)'}
                    strokeWidth="2.5"
                  />
                  <circle cx="190" cy="190" r="172" stroke={isDarkTheme ? '#A78BFA' : '#B8A8D9'} strokeWidth="2.5" strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 172}
                    strokeDashoffset={2 * Math.PI * 172 * (1 - progress)}
                    transform="rotate(-90 190 190)"
                    style={{
                      transition: prefersReduced ? 'none' : 'stroke-dashoffset 0.9s ease-out',
                      filter: isDarkTheme ? 'drop-shadow(0 0 8px rgba(139,92,246,0.65))' : 'drop-shadow(0 0 8px rgba(201,182,240,0.6))',
                    }}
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
                    animate={prefersReduced ? { opacity: 0.75 } : { opacity: [0.55, 1, 0.55] }}
                    transition={prefersReduced ? { duration: 0 } : { duration: 2, repeat: Infinity }}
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
              className="w-11 h-11 rounded-full duezy-btn-secondary flex items-center justify-center active:scale-95"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => countdown.toggle({
                assignmentId: currentTask?.id,
                subjectId: currentTask?.subjectId,
                durationMinutes: currentStep.minutes,
                mode: currentStep.mode,
              })}
              aria-label={running ? 'Pause session' : 'Start session'}
              className="w-14 h-14 rounded-full duezy-btn-primary flex items-center justify-center hover:scale-105 active:scale-95"
            >
              {running ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-0.5" />}
            </button>

            <button
              type="button" onClick={handleStop} aria-label="End session"
              className="w-11 h-11 rounded-full duezy-btn-secondary flex items-center justify-center active:scale-95"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          </div>

          {countdown.pendingManualSaveCount > 0 && (
            <div role="status" className="mt-3 flex flex-col items-center gap-2 rounded-xl border border-amber-300/20 bg-amber-300/5 px-3 py-2 text-center sm:flex-row sm:justify-center">
              <p className="max-w-md break-words text-xs text-amber-100/90">
                {countdown.manualSaveError
                  ? `A stopped session is waiting to save: ${countdown.manualSaveError}`
                  : `${countdown.pendingManualSaveCount} stopped session${countdown.pendingManualSaveCount === 1 ? '' : 's'} still saving.`}
              </p>
              <button type="button" onClick={() => void countdown.retryPendingManualSessions()} className="shrink-0 rounded-lg border border-amber-200/25 px-3 py-1.5 text-xs font-medium text-amber-100 transition hover:bg-amber-200/10">Retry save</button>
            </div>
          )}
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
              <span className="text-[11px] text-[var(--duezy-accent-strong)] tabular-nums">{focusMinutes} min</span>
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
                        ? 'duezy-btn-selected border border-[var(--duezy-border)] font-semibold'
                        : 'duezy-btn-secondary'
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
                className="px-3 py-1.5 rounded-xl duezy-btn-secondary text-xs font-medium"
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
          <div className="duezy-glass animate-float-a rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold text-slate-300">Current Task</h2>
              <button type="button" onClick={() => setTaskPickerOpen(true)} className="rounded-lg duezy-btn-secondary px-2.5 py-1 text-[11px] font-medium">Change task</button>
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
                {currentTask?.deadlineDate && <p className="mt-1 text-[11px] text-slate-500">Due {formatShortDate(currentTask.deadlineDate)}</p>}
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
      <section aria-labelledby="focus-history-heading" className="duezy-glass mx-auto w-full max-w-5xl rounded-2xl p-4 sm:p-5">
        <header className="flex items-center justify-between gap-3">
          <div>
            <h2 id="focus-history-heading" className="text-sm font-semibold text-white">Focus History</h2>
            <p className="mt-1 text-xs text-slate-400">Your saved focus and break sessions.</p>
          </div>
          {!loading && !focusSessionLoadError && <span className="rounded-full border border-blue-400/15 bg-blue-500/10 px-2.5 py-1 text-[11px] text-slate-300">{focusSessions.length} {focusSessions.length === 1 ? 'session' : 'sessions'}</span>}
        </header>

        {loading ? (
          <p role="status" className="mt-4 rounded-xl border border-blue-500/10 bg-white/[0.02] p-4 text-center text-sm text-slate-400">Loading your session history…</p>
        ) : focusSessionLoadError ? (
          <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-200">Could not load your focus history: {focusSessionLoadError}</p>
        ) : focusSessions.length === 0 ? (
          <p className="mt-4 rounded-xl border border-blue-500/10 bg-white/[0.02] p-5 text-center text-sm text-slate-400">No saved sessions yet. Completed sessions will appear here.</p>
        ) : (
          <div className="mt-4 max-h-[28rem] divide-y divide-blue-500/10 overflow-y-auto pr-1">
            {focusSessions.map((session) => {
              const task = session.assignmentId
                ? assignments.find((assignment) => assignment.id === session.assignmentId)
                : undefined
              const duration = session.durationMinutes
              return (
                <article key={session.id} className="flex flex-col gap-2 py-3 first:pt-1 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium text-white">{task?.title ?? (session.assignmentId ? 'Assignment unavailable' : 'Independent session')}</p>
                    <p className="mt-1 text-xs text-slate-400">{formatSessionDate(session.completedAt)}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full border border-blue-400/15 bg-blue-500/10 px-2.5 py-1 text-xs text-slate-300">{duration} {duration === 1 ? 'min' : 'mins'}</span>
                    <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${session.mode === 'break' ? 'border-violet-300/20 bg-violet-400/10 text-violet-200' : 'border-sky-300/20 bg-sky-400/10 text-sky-200'}`}>{session.mode === 'break' ? 'Break' : 'Focus'}</span>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
      <Modal
        open={taskPickerOpen}
        onClose={() => setTaskPickerOpen(false)}
        title="Choose a task"
        subtitle="Your focus session will be linked to the selected assignment."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-3">
          {loading ? (
            <p role="status" className="rounded-xl border border-blue-500/10 bg-white/[0.03] p-4 text-center text-sm text-slate-400">Loading your assignments…</p>
          ) : assignmentLoadError ? (
            <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-200">Could not load your assignments: {assignmentLoadError}</p>
          ) : pendingTasks.length === 0 ? (
            <p className="rounded-xl border border-blue-500/10 bg-white/[0.03] p-4 text-center text-sm text-slate-400">No active assignments are available. You can still focus without linking a task.</p>
          ) : (
            <div className="max-h-[52vh] space-y-2 overflow-y-auto pr-1">
              {pendingTasks.map((task) => {
                const subject = subjects.find((item) => item.id === task.subjectId)
                const selected = currentTask?.id === task.id
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => selectTask(task.id)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${selected ? 'duezy-btn-selected border-[var(--duezy-border)]' : 'duezy-btn-secondary'}`}
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-400/20 bg-blue-500/15 text-sky-300"><NotebookPen size={16} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-medium text-white">{task.title}</span>
                      <span className="mt-1 block text-xs text-slate-400">{subject?.name ?? 'No subject'}{task.deadlineDate ? ` · Due ${formatShortDate(task.deadlineDate)}` : ' · No due date'}</span>
                    </span>
                    {selected && <span className="mt-1 text-xs font-medium text-sky-300">Selected</span>}
                  </button>
                )
              })}
            </div>
          )}
          <div className="flex justify-end border-t border-white/10 pt-4">
            <button type="button" onClick={() => selectTask()} className="rounded-xl border border-blue-400/20 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-sky-300/40 hover:bg-white/5 hover:text-white">Continue without a task</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
