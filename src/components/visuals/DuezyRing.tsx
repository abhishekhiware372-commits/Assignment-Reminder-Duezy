import { useId } from 'react'
import { useReducedMotion } from 'framer-motion'

interface DuezyRingProps {
  size?: number
  variant?: 'intro' | 'focus' | 'logo'
  className?: string
  paused?: boolean
}

/**
 * Signature Duezy intertwined blue energy ring.
 * Uses multi-layered asymmetrical organic bezier strands rotating at different speeds
 * with icy-white highlights and electric-blue glow.
 */
export function DuezyRing({
  size = 280,
  variant = 'focus',
  className = '',
  paused = false,
}: DuezyRingProps) {
  const uid = useId().replace(/:/g, '')
  const prefersReduced = useReducedMotion()
  const animate = !prefersReduced && !paused
  const isLogo = variant === 'logo'

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none pointer-events-none ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* Subtle ambient radial aura */}
      {!isLogo && (
        <div
          className="absolute inset-[8%] rounded-full blur-2xl opacity-55"
          style={{
            background:
              'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(37,99,235,0.16) 45%, rgba(3,6,13,0) 75%)',
          }}
        />
      )}

      <svg
        viewBox="0 0 320 320"
        className="w-full h-full overflow-visible"
        fill="none"
      >
        <defs>
          <linearGradient id={`${uid}-strand-1`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#38BDF8" stopOpacity="0.9" />
            <stop offset="75%" stopColor="#2563EB" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.15" />
          </linearGradient>

          <linearGradient id={`${uid}-strand-2`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#60A5FA" stopOpacity="0.85" />
            <stop offset="80%" stopColor="#1D4ED8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0.1" />
          </linearGradient>

          <linearGradient id={`${uid}-strand-3`} x1="15%" y1="100%" x2="85%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
            <stop offset="30%" stopColor="#7DD3FC" stopOpacity="0.85" />
            <stop offset="70%" stopColor="#3B82F6" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#1E40AF" stopOpacity="0.08" />
          </linearGradient>

          <filter id={`${uid}-glow`} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation={isLogo ? '1.8' : '4.5'} result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Outer soft halo */}
        <g
          className={animate ? 'animate-ring-breathe' : ''}
          style={{ transformOrigin: '160px 160px' }}
        >
          <path
            d="M 160 36 C 232 32, 286 92, 280 162 C 274 234, 218 286, 152 280 C 82 274, 34 218, 40 150 C 46 82, 98 40, 160 36 Z"
            stroke={`url(#${uid}-strand-2)`}
            strokeWidth={isLogo ? '14' : '6'}
            strokeOpacity={isLogo ? '0.45' : '0.28'}
            filter={isLogo ? undefined : `url(#${uid}-glow)`}
          />
        </g>

        {/* Strand 1: Asymmetrical primary fluid loop */}
        <g
          className={animate ? 'animate-ring-slow' : ''}
          style={{ transformOrigin: '160px 160px' }}
          filter={`url(#${uid}-glow)`}
        >
          <path
            d="M 162 42 C 230 38, 284 96, 276 166 C 268 232, 212 276, 146 272 C 80 268, 38 212, 46 146 C 54 84, 102 46, 162 42 Z"
            stroke={`url(#${uid}-strand-1)`}
            strokeWidth={isLogo ? '16' : '3.2'}
            strokeLinecap="round"
          />
          <path
            d="M 152 50 C 218 44, 272 98, 266 160 C 260 222, 206 270, 144 264 C 86 258, 46 202, 54 142 C 62 84, 102 56, 152 50 Z"
            stroke={`url(#${uid}-strand-3)`}
            strokeWidth={isLogo ? '10' : '1.6'}
            strokeOpacity="0.8"
            strokeLinecap="round"
          />
        </g>

        {/* Strand 2: Counter-rotating intertwined ellipse */}
        <g
          className={animate ? 'animate-ring-reverse' : ''}
          style={{ transformOrigin: '160px 160px' }}
          filter={`url(#${uid}-glow)`}
        >
          <path
            d="M 174 44 C 242 54, 280 116, 268 182 C 256 246, 194 282, 132 268 C 68 254, 34 192, 48 128 C 62 66, 114 36, 174 44 Z"
            stroke={`url(#${uid}-strand-2)`}
            strokeWidth={isLogo ? '14' : '2.8'}
            strokeLinecap="round"
          />
          <path
            d="M 142 46 C 206 34, 268 78, 276 146 C 284 214, 232 274, 164 276 C 98 278, 44 226, 44 158 C 44 92, 86 56, 142 46 Z"
            stroke={`url(#${uid}-strand-1)`}
            strokeWidth={isLogo ? '9' : '1.5'}
            strokeOpacity="0.7"
            strokeLinecap="round"
          />
        </g>

        {/* Strand 3: Fine icy-white inner filament */}
        {!isLogo && (
          <g
            className={animate ? 'animate-ring-breathe' : ''}
            style={{ transformOrigin: '160px 160px' }}
          >
            <path
              d="M 160 54 C 220 50, 266 102, 262 162 C 258 222, 208 266, 148 262 C 92 258, 52 208, 58 148 C 64 90, 108 58, 160 54 Z"
              stroke={`url(#${uid}-strand-3)`}
              strokeWidth="1.25"
              strokeOpacity="0.75"
              strokeDasharray="160 70 90 50"
              strokeLinecap="round"
            />
          </g>
        )}
      </svg>
    </div>
  )
}
