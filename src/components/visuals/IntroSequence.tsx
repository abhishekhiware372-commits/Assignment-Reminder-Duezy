import { memo, useCallback, useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { DuezyLogoFormation } from './DuezyLogoFormation'

// ═══════════════════════════════════════════════════════════════════════════
// Easing helpers
// ═══════════════════════════════════════════════════════════════════════════

function easeInCubic(t: number): number  { return t * t * t }
function easeOutCubic(t: number): number  { return 1 - Math.pow(1 - t, 3) }
function easeInOutSine(t: number): number { return -(Math.cos(Math.PI * t) - 1) / 2 }
function easeOutQuart(t: number): number  { return 1 - Math.pow(1 - t, 4) }
function clamp(v: number, lo: number, hi: number): number { return Math.max(lo, Math.min(hi, v)) }
function lerp(a: number, b: number, t: number): number { return a + (b - a) * t }

// ═══════════════════════════════════════════════════════════════════════════
// Ring strand path definitions
// ═══════════════════════════════════════════════════════════════════════════

const STRAND_DEFS = [
  // Outer soft halo — first to form, faintest
  {
    id: 's0',
    d: 'M 160 36 C 232 32, 286 92, 280 162 C 274 234, 218 286, 152 280 C 82 274, 34 218, 40 150 C 46 82, 98 40, 160 36 Z',
    strokeId: 'grad-2', strokeWidth: 7, strokeOpacity: 0.2,
    drawDuration: 820, drawDelay: 0,
    glowId: null, animClass: 'animate-ring-breathe', headGlow: false,
  },
  // Primary bright strand
  {
    id: 's1a',
    d: 'M 162 42 C 230 38, 284 96, 276 166 C 268 232, 212 276, 146 272 C 80 268, 38 212, 46 146 C 54 84, 102 46, 162 42 Z',
    strokeId: 'grad-1', strokeWidth: 3.2, strokeOpacity: 1,
    drawDuration: 720, drawDelay: 160,
    glowId: 'glow', animClass: 'animate-ring-slow', headGlow: true,
  },
  // Primary loop inner filament
  {
    id: 's1b',
    d: 'M 152 50 C 218 44, 272 98, 266 160 C 260 222, 206 270, 144 264 C 86 258, 46 202, 54 142 C 62 84, 102 56, 152 50 Z',
    strokeId: 'grad-3', strokeWidth: 1.6, strokeOpacity: 0.75,
    drawDuration: 620, drawDelay: 270,
    glowId: null, animClass: 'animate-ring-slow', headGlow: false,
  },
  // Counter-rotating intertwined ellipse
  {
    id: 's2a',
    d: 'M 174 44 C 242 54, 280 116, 268 182 C 256 246, 194 282, 132 268 C 68 254, 34 192, 48 128 C 62 66, 114 36, 174 44 Z',
    strokeId: 'grad-2', strokeWidth: 2.8, strokeOpacity: 1,
    drawDuration: 670, drawDelay: 210,
    glowId: 'glow', animClass: 'animate-ring-reverse', headGlow: true,
  },
  // Counter inner path
  {
    id: 's2b',
    d: 'M 142 46 C 206 34, 268 78, 276 146 C 284 214, 232 274, 164 276 C 98 278, 44 226, 44 158 C 44 92, 86 56, 142 46 Z',
    strokeId: 'grad-1', strokeWidth: 1.5, strokeOpacity: 0.65,
    drawDuration: 560, drawDelay: 350,
    glowId: null, animClass: 'animate-ring-reverse', headGlow: false,
  },
  // Fine icy inner filament — last to appear
  {
    id: 's3',
    d: 'M 160 54 C 220 50, 266 102, 262 162 C 258 222, 208 266, 148 262 C 92 258, 52 208, 58 148 C 64 90, 108 58, 160 54 Z',
    strokeId: 'grad-3', strokeWidth: 1.25, strokeOpacity: 0.7,
    drawDuration: 500, drawDelay: 440,
    glowId: null, animClass: 'animate-ring-breathe', headGlow: false,
  },
]

// Longest strand finishes at: 440 + 500 = 940ms after FormingRing mounts
const FALLBACK_LEN = 870

// ═══════════════════════════════════════════════════════════════════════════
// WaterCanvas — cinematic drop + ripple, all canvas ops via rAF
// ═══════════════════════════════════════════════════════════════════════════

interface WaterCanvasProps {
  onImpact: () => void
}

function WaterCanvas({ onImpact }: WaterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rafRef = useRef<number | null>(null)
  const impactFiredRef = useRef(false)
  const ripplesRef = useRef<{ t0: number; maxR: number }[]>([])
  const onImpactRef = useRef(onImpact)
  useEffect(() => { onImpactRef.current = onImpact }, [onImpact])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // Size canvas to viewport
    let W = canvas.width  = window.innerWidth
    let H = canvas.height = window.innerHeight
    let isMobile = W < 640
    const resize = () => {
      W = canvas.width  = window.innerWidth
      H = canvas.height = window.innerHeight
      isMobile = W < 640
    }
    window.addEventListener('resize', resize, { passive: true })

    const ctx = canvas.getContext('2d')!
    const buildPoolGradient = () => {
      const sy = H / 2
      const pg = ctx.createLinearGradient(0, sy, 0, sy + 65)
      pg.addColorStop(0, 'rgba(56, 189, 248, 0.065)')
      pg.addColorStop(1, 'rgba(56, 189, 248, 0)')
      return pg
    }
    let poolGrad = buildPoolGradient()
    const handleResize = () => {
      resize()
      poolGrad = buildPoolGradient()
    }
    window.removeEventListener('resize', resize)
    window.addEventListener('resize', handleResize, { passive: true })

    const start = performance.now()
    let lastDrawAt = 0

    // ── Timeline (ms from sequence start) ──
    const T_WATER  = 150   // water surface fades in
    const T_FALL   = 320   // droplet starts falling
    const T_DUR    = 580   // fall animation duration → impact at 900ms
    const T_IMPACT = T_FALL + T_DUR  // 900ms
    const SPLASH_ANGLES = [-52, -32, -14, 0, 14, 32, 52]

    const draw = (now: number) => {
      if (isMobile && now - lastDrawAt < 1000 / 30) {
        rafRef.current = requestAnimationFrame(draw)
        return
      }
      lastDrawAt = now
      const t = now - start
      const cx = W / 2
      // Water surface at screen center
      const sy = H / 2

      ctx.clearRect(0, 0, W, H)

      // ───────────────────────────────────────────────────────────────
      // 1. Water surface — subtle sine-wave line with under-glow
      // ───────────────────────────────────────────────────────────────
      if (t > T_WATER) {
        const wAlpha = clamp((t - T_WATER) / 500, 0, 1) * 0.28
        const wt = t * 0.00065

        ctx.save()
        ctx.globalAlpha = wAlpha

        // Sine-wave surface line
        ctx.beginPath()
        const sampleStep = isMobile ? 4 : 2
        for (let x = 0; x <= W; x += sampleStep) {
          const y = sy
            + Math.sin(x * 0.015 + wt) * 2.0
            + Math.sin(x * 0.031 + wt * 1.7) * 0.9
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
        }
        ctx.strokeStyle = 'rgba(147, 210, 250, 0.4)'
        ctx.lineWidth = 0.8
        ctx.stroke()

        // Soft glow pool below surface (cached gradient)
        ctx.fillStyle = poolGrad
        ctx.fillRect(0, sy, W, 65)

        ctx.restore()
      }

      // ───────────────────────────────────────────────────────────────
      // 2. Falling droplet
      // ───────────────────────────────────────────────────────────────
      if (t >= T_FALL && t < T_IMPACT) {
        const ft = clamp((t - T_FALL) / T_DUR, 0, 1)
        const startY = sy - 215
        const dy = startY + (sy - startY) * easeInCubic(ft)
        const spd = easeInCubic(ft)  // 0 → 1 as it falls

        ctx.save()
        ctx.translate(cx, dy)
        // Squash & stretch: compress width, elongate height at speed
        const sx = 1 / (1 + spd * 0.18)
        const sy2 = 1 + spd * 0.18
        ctx.scale(sx, sy2)

        // Outer luminous glow halo
        const halo = ctx.createRadialGradient(0, 0, 0, 0, 2, 18)
        halo.addColorStop(0, 'rgba(255, 255, 255, 0.55)')
        halo.addColorStop(0.35, 'rgba(186, 230, 253, 0.3)')
        halo.addColorStop(1, 'rgba(56, 189, 248, 0)')
        ctx.beginPath()
        ctx.arc(0, 2, 18, 0, Math.PI * 2)
        ctx.fillStyle = halo
        ctx.fill()

        // Drop core
        const core = ctx.createRadialGradient(-2.5, -1.5, 0.5, 0, 2, 7.5)
        core.addColorStop(0, 'rgba(224, 242, 254, 0.98)')
        core.addColorStop(0.45, 'rgba(186, 230, 253, 0.92)')
        core.addColorStop(0.8, 'rgba(56, 189, 248, 0.78)')
        core.addColorStop(1, 'rgba(37, 99, 235, 0.5)')
        ctx.beginPath()
        ctx.arc(0, 2, 7.5, 0, Math.PI * 2)
        ctx.fillStyle = core
        ctx.fill()

        // Specular highlight
        ctx.beginPath()
        ctx.arc(-2.2, -0.5, 2.2, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
        ctx.fill()

        // Motion trail — faint streaky blur behind drop
        if (ft > 0.18) {
          const tAlpha = clamp((ft - 0.18) / 0.82, 0, 1) * 0.2
          const tLen = spd * 36
          const trail = ctx.createLinearGradient(0, -tLen, 0, -4)
          trail.addColorStop(0, 'rgba(186, 230, 253, 0)')
          trail.addColorStop(1, `rgba(186, 230, 253, ${tAlpha})`)
          ctx.beginPath()
          ctx.moveTo(-2.5, -5)
          ctx.lineTo(2.5, -5)
          ctx.lineTo(1.2, -tLen)
          ctx.lineTo(-1.2, -tLen)
          ctx.closePath()
          ctx.fillStyle = trail
          ctx.fill()
        }
        ctx.restore()
      }

      // ───────────────────────────────────────────────────────────────
      // 3. Impact — flash, micro-splash, expanding ripples
      // ───────────────────────────────────────────────────────────────
      if (t >= T_IMPACT) {
        // Fire impact callback once
        if (!impactFiredRef.current) {
          impactFiredRef.current = true
          ripplesRef.current = [
            { t0: T_IMPACT,       maxR: 50  },
            { t0: T_IMPACT +  95, maxR: 108 },
            { t0: T_IMPACT + 215, maxR: 165 },
            { t0: T_IMPACT + 390, maxR: 224 },
          ]
          onImpactRef.current()
        }

        const ia = t - T_IMPACT

        // Central flash bloom
        const flashT = clamp(ia / 220, 0, 1)
        if (flashT < 1) {
          const fa = (1 - flashT) * (1 - flashT) * 0.72
          const fr = flashT * 42 + 10
          const fg = ctx.createRadialGradient(cx, sy, 0, cx, sy, fr)
          fg.addColorStop(0, `rgba(255, 255, 255, ${fa})`)
          fg.addColorStop(0.4, `rgba(186, 230, 253, ${fa * 0.5})`)
          fg.addColorStop(1, 'rgba(56, 189, 248, 0)')
          ctx.beginPath()
          ctx.arc(cx, sy, fr, 0, Math.PI * 2)
          ctx.fillStyle = fg
          ctx.fill()
        }

        // Upward micro-splash droplets
        const splashT = clamp(ia / 310, 0, 1)
        if (splashT < 1) {
          SPLASH_ANGLES.forEach((deg) => {
            const rad = (deg * Math.PI) / 180 - Math.PI / 2
            const dist = easeOutCubic(splashT) * (15 + Math.abs(deg) * 0.22)
            const sx2 = cx + Math.cos(rad) * dist * 0.5
            const isy = sy + Math.sin(rad) * dist * 0.5 - splashT * splashT * 36
            const sa  = (1 - splashT) * 0.72
            const r   = Math.max(0.1, 2.0 - splashT * 1.6)
            ctx.beginPath()
            ctx.arc(sx2, isy, r, 0, Math.PI * 2)
            ctx.fillStyle = `rgba(186, 230, 253, ${sa})`
            ctx.fill()
          })
        }

        // Elliptical ripples (perspective-compressed on water surface)
        ripplesRef.current.forEach((rpl) => {
          const age = t - rpl.t0
          if (age < 0) return
          const prog = clamp(age / 960, 0, 1)
          if (prog >= 1) return

          const r  = rpl.maxR * easeOutCubic(prog)
          // Opacity: peaks early, fades out
          const la = Math.pow(1 - prog, 1.6) * 0.82

          // Color: silver-white (impact) → icy sky-blue → electric blue
          const ct    = clamp((ia - 280) / 580, 0, 1)
          const red   = Math.round(lerp(218, 56,  ct))
          const green = Math.round(lerp(238, 189, ct))
          const blue  = Math.round(lerp(252, 248, ct))

          ctx.save()
          ctx.translate(cx, sy)
          ctx.scale(1, 0.36) // perspective squash
          ctx.beginPath()
          ctx.arc(0, 0, r, 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(${red}, ${green}, ${blue}, ${la})`
          ctx.lineWidth = Math.max(0.3, 1.8 * (1 - prog))
          ctx.stroke()
          ctx.restore()
        })
      }

      rafRef.current = requestAnimationFrame(draw)
    }

    rafRef.current = requestAnimationFrame(draw)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize', handleResize)
    }
  }, []) // stable: onImpactRef updated via separate effect

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// FormingRing — SVG with direct DOM writes (zero React re-renders per frame)
// ═══════════════════════════════════════════════════════════════════════════

const FormingRing = memo(function FormingRing({ settling }: { settling: boolean }) {
  const uid = useId().replace(/:/g, '')
  const drawRefs  = useRef<(SVGPathElement | null)[]>([])
  const headRefs  = useRef<(SVGPathElement | null)[]>([])
  const ghostRefs = useRef<(SVGPathElement | null)[]>([])
  const lenRef    = useRef<number[]>(STRAND_DEFS.map(() => FALLBACK_LEN))
  const rafRef    = useRef<number | null>(null)

  useEffect(() => {
    // Measure real path lengths from ghost paths
    const lens = ghostRefs.current.map((p) =>
      p && p.getTotalLength() > 0 ? p.getTotalLength() : FALLBACK_LEN,
    )
    lenRef.current = lens

    // Start fully hidden
    drawRefs.current.forEach((p, i) => {
      if (!p) return
      p.style.strokeDasharray  = `${lens[i]}`
      p.style.strokeDashoffset = `${lens[i]}`
      p.style.opacity = '0'
    })
    headRefs.current.forEach((p, i) => {
      if (!p) return
      p.style.strokeDasharray  = `28 ${lens[i]}`
      p.style.strokeDashoffset = `${lens[i]}`
      p.style.opacity = '0'
      p.style.display = ''
    })

    const isMobile = window.innerWidth < 640
    const start = performance.now()
    let lastFrameAt = 0

    const tick = (now: number) => {
      if (isMobile && now - lastFrameAt < 1000 / 30) {
        rafRef.current = requestAnimationFrame(tick)
        return
      }
      lastFrameAt = now
      const el = now - start
      let running = false

      STRAND_DEFS.forEach((s, i) => {
        const local = el - s.drawDelay
        if (local <= 0) { running = true; return }

        const rawF = clamp(local / s.drawDuration, 0, 1)
        const f    = easeInOutSine(rawF)      // smooth draw front
        const hf   = easeOutQuart(rawF)       // head leads slightly

        const len = lenRef.current[i]
        const dp  = drawRefs.current[i]
        if (dp) {
          dp.style.strokeDashoffset = `${len - f * len}`
          dp.style.opacity = s.strokeOpacity.toString()
        }

        if (s.headGlow) {
          const hp = headRefs.current[i]
          if (hp) {
            hp.style.strokeDashoffset = `${len - hf * len + 14}`
            // fade head glow in quickly, fade out near completion
            const headAlpha = rawF < 0.95
              ? clamp(rawF * 5, 0, 0.78)
              : clamp((1 - rawF) * 20, 0, 0.78)
            hp.style.opacity = `${headAlpha}`
          }
        }

        if (rawF < 1) running = true
      })

      if (running) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        // All done: hide head glows cleanly so filtered paths don't linger
        headRefs.current.forEach((p) => {
          if (p) {
            p.style.opacity = '0'
            p.style.display = 'none'
          }
        })
      }
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => { if (rafRef.current !== null) cancelAnimationFrame(rafRef.current) }
  }, []) // runs once on mount

  return (
    <svg viewBox="0 0 320 320" className="w-full h-full overflow-visible" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-grad-1`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"   stopColor="#E0F2FE" stopOpacity="0.95" />
          <stop offset="35%"  stopColor="#38BDF8" stopOpacity="0.9" />
          <stop offset="75%"  stopColor="#2563EB" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.15" />
        </linearGradient>
        <linearGradient id={`${uid}-grad-2`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%"   stopColor="#BAE6FD" stopOpacity="0.95" />
          <stop offset="40%"  stopColor="#60A5FA" stopOpacity="0.85" />
          <stop offset="80%"  stopColor="#1D4ED8" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id={`${uid}-grad-3`} x1="15%" y1="100%" x2="85%" y2="0%">
          <stop offset="0%"   stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="30%"  stopColor="#7DD3FC" stopOpacity="0.85" />
          <stop offset="70%"  stopColor="#3B82F6" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#1E40AF" stopOpacity="0.08" />
        </linearGradient>
        {/* Tightly bounded bloom glow (~10px spread on 320px viewBox) */}
        <filter id={`${uid}-glow`} x="-14%" y="-14%" width="128%" height="128%">
          <feGaussianBlur stdDeviation="3.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        {/* Tightly bounded hot-white glow (~18px spread on 320px viewBox) */}
        <filter id={`${uid}-hglow`} x="-18%" y="-18%" width="136%" height="136%">
          <feGaussianBlur stdDeviation="6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {STRAND_DEFS.map((s, i) => (
        <g
          key={s.id}
          className={settling ? s.animClass : ''}
          style={{ transformOrigin: '160px 160px', transform: 'translateZ(0)' }}
        >
          {/* Ghost path — solely for getTotalLength() measurement */}
          <path
            ref={(el) => { ghostRefs.current[i] = el }}
            d={s.d}
            stroke="transparent"
            strokeWidth={s.strokeWidth}
            fill="none"
          />
          {/* Main draw stroke — mutated directly by rAF loop */}
          <path
            ref={(el) => { drawRefs.current[i] = el }}
            d={s.d}
            stroke={`url(#${uid}-${s.strokeId})`}
            strokeWidth={s.strokeWidth}
            strokeLinecap="round"
            fill="none"
            filter={s.glowId ? `url(#${uid}-${s.glowId})` : undefined}
            style={{
              strokeDasharray:  FALLBACK_LEN,
              strokeDashoffset: FALLBACK_LEN,
              opacity: 0,
            }}
          />
          {/* Travelling hot-white head glow — only on brightest strands */}
          {s.headGlow && (
            <path
              ref={(el) => { headRefs.current[i] = el }}
              d={s.d}
              stroke="#E0F9FF"
              strokeWidth={s.strokeWidth * 2.6}
              strokeLinecap="round"
              fill="none"
              filter={`url(#${uid}-hglow)`}
              style={{
                strokeDasharray:  `28 ${FALLBACK_LEN}`,
                strokeDashoffset: FALLBACK_LEN,
                opacity: 0,
              }}
            />
          )}
        </g>
      ))}
    </svg>
  )
})

// ═══════════════════════════════════════════════════════════════════════════
// IntroSequence — phase orchestrator
// ═══════════════════════════════════════════════════════════════════════════

import duezyLogoNew from '../../assets/duezy-logo-new.png'

type Phase = 'atmosphere' | 'water' | 'forming' | 'settling' | 'text' | 'logo' | 'dissolve'

interface IntroSequenceProps {
  onComplete: () => void
  onRevealDashboard?: () => void
}

export function IntroSequence({ onComplete, onRevealDashboard }: IntroSequenceProps) {
  const prefersReduced = useReducedMotion()
  const [phase, setPhase] = useState<Phase>('atmosphere')
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])

  // Keep latest callbacks in refs so callbacks never go stale
  const onCompleteRef = useRef(onComplete)
  const onRevealDashboardRef = useRef(onRevealDashboard)
  useEffect(() => { onCompleteRef.current = onComplete }, [onComplete])
  useEffect(() => { onRevealDashboardRef.current = onRevealDashboard }, [onRevealDashboard])

  // Preload and decode official logo asset so Phase 2 paints without decode flicker
  useEffect(() => {
    const img = new Image()
    img.src = duezyLogoNew
    img.decode?.().catch(() => {})
  }, [])

  // Cleanup all pending timers on unmount (React Strict Mode safe)
  useEffect(() => () => {
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []
  }, [])

  // Reduced-motion fast path
  useEffect(() => {
    if (!prefersReduced) return
    const t1 = setTimeout(() => onRevealDashboardRef.current?.(), 150)
    const t2 = setTimeout(() => onCompleteRef.current(), 380)
    timersRef.current.push(t1, t2)
  }, [prefersReduced])

  // Start water layer shortly after mount
  useEffect(() => {
    if (prefersReduced) return
    const t = setTimeout(() => setPhase('water'), 80)
    timersRef.current.push(t)
  }, [prefersReduced])

  // Called by WaterCanvas at the moment the drop hits the surface (~900ms)
  const handleImpact = useCallback(() => {
    const push = (fn: () => void, ms: number) => {
      const t = setTimeout(fn, ms)
      timersRef.current.push(t)
    }
    push(() => setPhase('forming'),             820)        // ring strands begin drawing
    push(() => setPhase('settling'),            820 + 980)  // ring settled, CSS rotation
    push(() => setPhase('text'),                820 + 1240) // prompt text fades in
    push(() => setPhase('logo'),                820 + 2800) // official logo reveals smoothly
    push(() => {
      setPhase('dissolve')
      onRevealDashboardRef.current?.()
    },                                          820 + 4950) // begin cross-fade into dashboard
    push(() => onCompleteRef.current(),         820 + 5750) // unmount intro overlay cleanly
  }, [])

  const isRingVisible = phase === 'forming' || phase === 'settling' || phase === 'text' || phase === 'logo'
  const isLogoPhase   = phase === 'logo'
  const isDissolving  = phase === 'dissolve'
  const showCanvas    = phase === 'atmosphere' || phase === 'water' || phase === 'forming'

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isDissolving ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: isDissolving ? 0.85 : 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#020409] overflow-hidden select-none"
    >
      {/* ── Skip button ──────────────────────────────────────────────── */}
      <button
        type="button"
        onClick={() => onCompleteRef.current()}
        className="absolute top-6 right-6 px-3 py-1.5 rounded-full text-xs text-slate-400 hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 transition-colors z-40"
      >
        Skip
      </button>

      {/* ── Canvas water layer ───────────────────────────────────────── */}
      {/* Fades out gracefully as ring becomes visible */}
      <motion.div
        className="absolute inset-0 z-10 pointer-events-none"
        animate={{ opacity: isRingVisible || isDissolving ? 0 : 1 }}
        transition={{ duration: 0.95, ease: 'easeOut', delay: isRingVisible ? 0.2 : 0 }}
      >
        {showCanvas && <WaterCanvas onImpact={handleImpact} />}
      </motion.div>

      {/* ── Ambient blue radial glow ─────────────────────────────────── */}
      {/* Gathers during logo reveal and blooms outward when dissolving */}
      <motion.div
        className="absolute w-[540px] h-[540px] rounded-full blur-[120px] pointer-events-none z-10 will-change-transform"
        style={{
          background: 'radial-gradient(circle, rgba(56,189,248,0.28) 0%, rgba(99,102,241,0.16) 40%, rgba(37,99,235,0.18) 60%, transparent 74%)',
        }}
        animate={{
          opacity: isDissolving ? 0.95 : isLogoPhase ? 0.16 : isRingVisible ? 0.36 : 0,
          scale:   isDissolving ? 3.6  : isLogoPhase ? 1.15 : 1.0,
        }}
        transition={{
          opacity: { duration: isDissolving ? 0.85 : 0.9, ease: 'easeOut' },
          scale:   { duration: isDissolving ? 1.25 : 0.9, ease: [0.22, 1, 0.36, 1] },
        }}
      />

      {/* ── SVG Ring container ───────────────────────────────────────── */}
      {/* Converges smoothly inward toward center when transitioning to logo */}
      <motion.div
        className="relative z-20 flex items-center justify-center will-change-transform"
        style={{ width: 320, height: 320 }}
        animate={{
          opacity: isLogoPhase || isDissolving ? 0 : isRingVisible ? 1 : 0,
          scale:   isDissolving ? 0.4 : isLogoPhase ? 0.38 : isRingVisible ? 1 : 0.88,
        }}
        transition={{
          opacity: { duration: isLogoPhase ? 0.68 : 0.65, ease: [0.32, 0, 0.2, 1] },
          scale:   { duration: isLogoPhase ? 0.72 : 0.65, ease: [0.32, 0, 0.2, 1] },
        }}
      >
        {/* Inner aura behind ring strands */}
        <div
          className="absolute inset-[8%] rounded-full blur-2xl opacity-35 pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(56,189,248,0.18) 0%, rgba(37,99,235,0.12) 48%, transparent 75%)',
          }}
        />
        {/* Mount FormingRing when ring phase begins */}
        {(isRingVisible || isDissolving) && (
          <FormingRing settling={phase === 'settling' || phase === 'text' || isLogoPhase} />
        )}
      </motion.div>

      {/* ── Text overlay ─────────────────────────────────────────────── */}
      {/* Centered within the ring, fades cleanly before logo materializes */}
      <AnimatePresence>
        {phase === 'text' && (
          <motion.div
            key="intro-text"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="absolute z-30 flex flex-col items-center gap-2 text-center pointer-events-none px-6 will-change-transform"
          >
            <p
              className="text-[1.25rem] sm:text-[1.4rem] font-medium tracking-tight text-white leading-snug"
              style={{
                textShadow: '0 0 32px rgba(56,189,248,0.55), 0 2px 16px rgba(37,99,235,0.4)',
              }}
            >
              What&apos;s your plan for today?
            </p>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.48 }}
              transition={{ delay: 0.5, duration: 0.65 }}
              className="text-[0.68rem] font-light tracking-[0.24em] text-sky-300/60 uppercase"
            >
              Small steps. Bigger futures.
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Supplied white orbit logo formation ───────────────────────── */}
      <AnimatePresence>
        {(isLogoPhase || isDissolving) && (
          <motion.div
            key="white-orbit-logo"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.035, y: -8 }}
            transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none px-6"
          >
            <DuezyLogoFormation dissolving={isDissolving} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
