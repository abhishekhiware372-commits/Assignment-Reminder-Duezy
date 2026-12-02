import { useEffect, useId, useRef } from 'react'
import { motion } from 'framer-motion'
import duezyEmblem from '../../assets/duezy-emblem.png'
import duezyLogo from '../../assets/duezy-logo.jpg'

interface DuezyLogoFormationProps {
  dissolving: boolean
}

/**
 * Independent 3D spatial orbital ring that enters smoothly AFTER the D
 * silhouette has formed, rotating continuously around the emblem without
 * obscuring its left spine or asymmetric D shape.
 */
function LiveOrbitalRing() {
  const uid = useId().replace(/:/g, '')
  const trailRef = useRef<SVGPathElement>(null)
  const nodeRef = useRef<SVGCircleElement>(null)
  const nodeGlowRef = useRef<SVGCircleElement>(null)
  const gradRef = useRef<SVGLinearGradientElement>(null)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    const CX = 112
    const CY = 112
    const RX = 116
    const RY = 31
    const TILT = -0.27 // ~ -15.5 deg matching official emblem orbit
    const cosT = Math.cos(TILT)
    const sinT = Math.sin(TILT)

    const pt = (a: number) => {
      const lx = RX * Math.cos(a)
      const ly = RY * Math.sin(a)
      return {
        x: CX + lx * cosT - ly * sinT,
        y: CY + lx * sinT + ly * cosT,
      }
    }

    const start = performance.now()
    const SPEED = 1.35 // rad/s — smooth, controlled spatial orbit
    const TRAIL_SPAN = 1.6
    const TRAIL_STEPS = 20

    const tick = (now: number) => {
      const t = (now - start) / 1000
      const headAngle = -0.15 + t * SPEED
      const tailAngle = headAngle - TRAIL_SPAN

      // Depth: 0 behind the D emblem, 1 in front of the D emblem
      const depth = 0.5 + 0.5 * Math.sin(headAngle)

      const head = pt(headAngle)
      const tail = pt(tailAngle)

      if (trailRef.current) {
        let d = `M ${tail.x.toFixed(1)} ${tail.y.toFixed(1)}`
        for (let i = 1; i <= TRAIL_STEPS; i++) {
          const p = pt(tailAngle + (i / TRAIL_STEPS) * TRAIL_SPAN)
          d += ` L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`
        }
        trailRef.current.setAttribute('d', d)
        trailRef.current.style.opacity = (0.36 + depth * 0.56).toFixed(3)
      }

      if (gradRef.current) {
        gradRef.current.setAttribute('x1', tail.x.toFixed(1))
        gradRef.current.setAttribute('y1', tail.y.toFixed(1))
        gradRef.current.setAttribute('x2', head.x.toFixed(1))
        gradRef.current.setAttribute('y2', head.y.toFixed(1))
      }

      if (nodeRef.current) {
        nodeRef.current.setAttribute('cx', head.x.toFixed(1))
        nodeRef.current.setAttribute('cy', head.y.toFixed(1))
        nodeRef.current.setAttribute('r', (2.8 + depth * 1.8).toFixed(2))
        nodeRef.current.style.opacity = (0.48 + depth * 0.52).toFixed(3)
      }

      if (nodeGlowRef.current) {
        nodeGlowRef.current.setAttribute('cx', head.x.toFixed(1))
        nodeGlowRef.current.setAttribute('cy', head.y.toFixed(1))
        nodeGlowRef.current.setAttribute('r', (7.5 + depth * 5.0).toFixed(2))
        nodeGlowRef.current.style.opacity = (0.28 + depth * 0.55).toFixed(3)
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  return (
    <motion.svg
      viewBox="0 0 224 224"
      className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
      fill="none"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.65, delay: 1.05, ease: [0.22, 1, 0.36, 1] }}
    >
      <defs>
        <linearGradient
          ref={gradRef}
          id={`${uid}-trail`}
          gradientUnits="userSpaceOnUse"
          x1="20"
          y1="130"
          x2="210"
          y2="90"
        >
          <stop offset="0%" stopColor="#7C3AED" stopOpacity="0" />
          <stop offset="42%" stopColor="#6366F1" stopOpacity="0.42" />
          <stop offset="80%" stopColor="#38BDF8" stopOpacity="0.86" />
          <stop offset="100%" stopColor="#E0F2FE" stopOpacity="1" />
        </linearGradient>

        <radialGradient id={`${uid}-orb`}>
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="45%" stopColor="#7DD3FC" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>

        <filter id={`${uid}-glow`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Delicate tilted orbital guide */}
      <ellipse
        cx="112"
        cy="112"
        rx="116"
        ry="31"
        transform="rotate(-15.5 112 112)"
        stroke="rgba(125, 211, 252, 0.16)"
        strokeWidth="1"
      />

      {/* Live travelling luminous trail */}
      <path
        ref={trailRef}
        d="M 20 130"
        stroke={`url(#${uid}-trail)`}
        strokeWidth="2.0"
        strokeLinecap="round"
        filter={`url(#${uid}-glow)`}
      />

      {/* Orbiting energy sphere */}
      <circle ref={nodeGlowRef} cx="210" cy="90" r="10" fill={`url(#${uid}-orb)`} />
      <circle
        ref={nodeRef}
        cx="210"
        cy="90"
        r="3.8"
        fill="#E0F2FE"
        filter={`url(#${uid}-glow)`}
      />
    </motion.svg>
  )
}

/**
 * Structured cinematic formation of the official Duezy logo:
 * 1. Ring energy settles toward the left-center D axis
 * 2. Left straight vertical spine draws first (locking in D silhouette, never an O)
 * 3. Upper & lower asymmetric right ribbons sweep smoothly from the spine
 * 4. Official crystalline D emblem surfaces reveal left-to-right in sync
 * 5. Independent spatial orbital ring fades in around the formed D and rotates continuously
 * 6. Official Duezy wordmark sweeps in cleanly below
 */
export function DuezyLogoFormation({ dissolving }: DuezyLogoFormationProps) {
  const uid = useId().replace(/:/g, '')

  return (
    <motion.div
      initial={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
      animate={
        dissolving
          ? { opacity: 0, scale: 1.07, y: -10, filter: 'blur(12px)' }
          : { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }
      }
      transition={{
        duration: dissolving ? 0.78 : 0.4,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="relative w-[230px] sm:w-[290px] md:w-[320px] aspect-square flex flex-col items-center justify-center pointer-events-none select-none"
    >
      {/* ── Upper Emblem Stage (square 224x224 coordinate space) ──────── */}
      <div className="relative w-[70%] aspect-square flex items-center justify-center">
        {/* Phase 1: Soft inward energy convergence toward the D's left spine & core */}
        <motion.div
          initial={{ opacity: 0.75, scale: 1.25 }}
          animate={{ opacity: 0, scale: 0.85 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 rounded-full blur-xl pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 42% 50%, rgba(56,189,248,0.35) 0%, rgba(99,102,241,0.18) 45%, transparent 72%)',
          }}
        />

        {/* Phase 2: Structured D light-contour drawing (left spine -> right curves) */}
        <motion.svg
          viewBox="0 0 224 224"
          className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          fill="none"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0.22 }}
          transition={{ duration: 0.55, delay: 1.05, ease: 'easeOut' }}
        >
          <defs>
            <linearGradient id={`${uid}-dstroke`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="48%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>

          {/* 2A. Left vertical structural spine — draws first so D is unmistakable */}
          <motion.path
            d="M 40 34 L 40 188"
            pathLength={1}
            strokeDasharray={1}
            stroke={`url(#${uid}-dstroke)`}
            strokeWidth="2.6"
            strokeLinecap="round"
            initial={{ strokeDashoffset: 1, opacity: 0 }}
            animate={{ strokeDashoffset: 0, opacity: 1 }}
            transition={{ duration: 0.44, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* 2B. Upper sweeping D curve flowing directly from top-left spine corner */}
          <motion.path
            d="M 40 34 C 118 32, 178 60, 182 111"
            pathLength={1}
            strokeDasharray={1}
            stroke={`url(#${uid}-dstroke)`}
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={{ strokeDashoffset: 1, opacity: 0 }}
            animate={{ strokeDashoffset: 0, opacity: 1 }}
            transition={{ duration: 0.54, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* 2C. Lower sweeping D curve flowing directly from bottom-left spine corner */}
          <motion.path
            d="M 40 188 C 118 190, 178 162, 182 111"
            pathLength={1}
            strokeDasharray={1}
            stroke={`url(#${uid}-dstroke)`}
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={{ strokeDashoffset: 1, opacity: 0 }}
            animate={{ strokeDashoffset: 0, opacity: 1 }}
            transition={{ duration: 0.54, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* 2D. Inner vertical facet & diagonal crystal fold */}
          <motion.path
            d="M 68 38 L 68 184"
            pathLength={1}
            strokeDasharray={1}
            stroke="#7DD3FC"
            strokeWidth="1.2"
            strokeLinecap="round"
            initial={{ strokeDashoffset: 1, opacity: 0 }}
            animate={{ strokeDashoffset: 0, opacity: 0.6 }}
            transition={{ duration: 0.42, delay: 0.44, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.path
            d="M 42 186 C 72 132, 126 112, 152 62"
            pathLength={1}
            strokeDasharray={1}
            stroke="#BAE6FD"
            strokeWidth="1.4"
            strokeLinecap="round"
            initial={{ strokeDashoffset: 1, opacity: 0 }}
            animate={{ strokeDashoffset: 0, opacity: 0.7 }}
            transition={{ duration: 0.5, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
          />
        </motion.svg>

        {/* Phase 3: Official crystalline D emblem surfaces reveal left-to-right */}
        {/* Rectangular-feathered mask preserves sharp straight left spine & corners (never rounds into an O) */}
        <motion.div
          className="relative w-full h-full flex items-center justify-center overflow-hidden"
          style={{
            maskImage:
              'linear-gradient(90deg, transparent 5%, black 15%, black 83%, transparent 94%), linear-gradient(180deg, transparent 5%, black 15%, black 85%, transparent 95%)',
            WebkitMaskImage:
              'linear-gradient(90deg, transparent 5%, black 15%, black 83%, transparent 94%), linear-gradient(180deg, transparent 5%, black 15%, black 85%, transparent 95%)',
            maskComposite: 'intersect',
            WebkitMaskComposite: 'source-in',
          }}
          initial={{
            clipPath: 'inset(0% 100% 0% 0%)',
            opacity: 0,
          }}
          animate={{
            clipPath: 'inset(0% 0% 0% 0%)',
            opacity: 1,
          }}
          transition={{
            clipPath: { duration: 0.78, delay: 0.36, ease: [0.22, 1, 0.36, 1] },
            opacity: { duration: 0.52, delay: 0.36, ease: 'easeOut' },
          }}
        >
          <img
            src={duezyEmblem}
            alt=""
            draggable={false}
            className="w-full h-full object-contain mix-blend-screen select-none"
          />

          {/* Restrained diagonal light sweep across the formed D */}
          <motion.div
            initial={{ x: '-130%', opacity: 0 }}
            animate={{ x: '150%', opacity: [0, 0.3, 0] }}
            transition={{
              duration: 0.9,
              delay: 1.15,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute inset-y-0 w-1/2 pointer-events-none"
            style={{
              background:
                'linear-gradient(108deg, transparent 0%, rgba(224,242,254,0.45) 50%, transparent 100%)',
              mixBlendMode: 'screen',
            }}
          />
        </motion.div>

        {/* Central starlight ignition inside the open D core */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 1.2, 1], opacity: [0, 0.9, 0.62] }}
          transition={{ duration: 0.65, delay: 0.92, ease: [0.22, 1, 0.36, 1] }}
          className="absolute w-7 h-7 rounded-full blur-sm pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(56,189,248,0.65) 45%, transparent 75%)',
          }}
        />

        {/* Phase 4: Separate continuously rotating orbital ring (enters after D is formed) */}
        <LiveOrbitalRing />
      </div>

      {/* ── Phase 5: Official Duezy Wordmark Reveal ───────────────────── */}
      <motion.div
        className="relative w-full h-[30%] -mt-2 sm:-mt-3 flex items-start justify-center overflow-hidden"
        initial={{
          clipPath: 'inset(0% 100% 0% 0%)',
          opacity: 0,
          y: 5,
        }}
        animate={{
          clipPath: 'inset(0% 0% 0% 0%)',
          opacity: 1,
          y: 0,
        }}
        transition={{
          clipPath: { duration: 0.68, delay: 0.98, ease: [0.22, 1, 0.36, 1] },
          opacity: { duration: 0.5, delay: 0.98, ease: 'easeOut' },
          y: { duration: 0.58, delay: 0.98, ease: [0.22, 1, 0.36, 1] },
        }}
      >
        <div
          className="relative w-full h-[330%] -mt-[222%]"
          style={{
            maskImage:
              'radial-gradient(ellipse 48% 20% at 50% 82%, rgba(0,0,0,1) 70%, rgba(0,0,0,0) 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 48% 20% at 50% 82%, rgba(0,0,0,1) 70%, rgba(0,0,0,0) 100%)',
          }}
        >
          <img
            src={duezyLogo}
            alt="Duezy"
            draggable={false}
            className="w-full h-full object-contain mix-blend-screen select-none"
          />
        </div>
      </motion.div>
    </motion.div>
  )
}
