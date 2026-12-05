import { motion, useReducedMotion } from 'framer-motion'
import duezyLogoNew from '../../assets/duezy-logo-new.png'

interface DuezyLogoFormationProps {
  dissolving: boolean
}

/**
 * GPU-composited cinematic logo reveal for IntroSequence:
 * - Scales smoothly from 0.85 -> 1 with soft radial glow and gentle light sweep.
 * - Uses transform/opacity compositing instead of per-frame clipPath interpolation
 *   to maintain smooth 60 FPS with identical visual appearance.
 */
export function DuezyLogoFormation({ dissolving }: DuezyLogoFormationProps) {
  const prefersReduced = Boolean(useReducedMotion())

  const featherMask = {
    maskImage: 'radial-gradient(ellipse 76% 76% at 50% 49%, black 60%, transparent 94%)',
    WebkitMaskImage: 'radial-gradient(ellipse 76% 76% at 50% 49%, black 60%, transparent 94%)',
  }

  return (
    <motion.div
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 6 }}
      animate={
        dissolving
          ? { opacity: 0, scale: 1.02, y: -4 }
          : { opacity: 1, scale: 1, y: 0 }
      }
      transition={{
        duration: prefersReduced ? 0.15 : dissolving ? 0.78 : 0.82,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="relative flex flex-col items-center justify-center pointer-events-none select-none will-change-transform"
      style={{ width: 'min(82vw, 420px)' }}
      role="img"
      aria-label="Duezy official logo"
    >
      {/* Very soft GPU-friendly ambient glow that settles and fades on completion */}
      <motion.div
        className="absolute inset-[14%] rounded-full blur-2xl pointer-events-none will-change-transform"
        initial={prefersReduced ? { opacity: 0.35 } : { opacity: 0, scale: 0.85 }}
        animate={
          dissolving
            ? { opacity: 0, scale: 0.96 }
            : { opacity: 0.52, scale: 1 }
        }
        transition={{ duration: prefersReduced ? 0.15 : dissolving ? 0.65 : 0.9, ease: [0.22, 1, 0.36, 1] }}
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(56, 189, 248, 0.24) 0%, rgba(37, 99, 235, 0.16) 48%, transparent 74%)',
        }}
      />

      <div className="relative w-full aspect-square overflow-hidden" style={featherMask}>
        {/* Emblem reveal (top 59% static clip, GPU scale + opacity animation) */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            opacity: { duration: prefersReduced ? 0.14 : 0.58, ease: [0.22, 1, 0.36, 1] },
            scale: { duration: prefersReduced ? 0 : 0.78, ease: [0.22, 1, 0.36, 1] },
          }}
          className="absolute inset-0 will-change-transform"
          style={{ clipPath: 'inset(0% 0% 41% 0%)' }}
        >
          <img
            src={duezyLogoNew}
            alt="Duezy"
            draggable={false}
            decoding="sync"
            className="h-full w-full object-contain mix-blend-screen"
          />
        </motion.div>

        {/* Subtle checkmark highlight reveal via GPU transform mask */}
        {!prefersReduced && !dissolving && (
          <motion.div
            initial={{ opacity: 0, x: '-16%' }}
            animate={{ opacity: [0, 0.32, 0], x: '12%' }}
            transition={{
              duration: 0.68,
              delay: 0.18,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute inset-0 will-change-transform pointer-events-none"
            style={{ clipPath: 'inset(18% 24% 41% 34%)' }}
          >
            <img
              src={duezyLogoNew}
              alt=""
              draggable={false}
              decoding="sync"
              className="h-full w-full object-contain mix-blend-screen"
            />
          </motion.div>
        )}

        {/* Gentle diagonal light sweep across the logo */}
        {!prefersReduced && !dissolving && (
          <motion.div
            initial={{ x: '-140%', y: '10%', opacity: 0 }}
            animate={{ x: '260%', y: '-18%', opacity: [0, 0.55, 0] }}
            transition={{ duration: 0.68, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-0 top-[18%] h-[42%] w-[26%] rotate-[22deg] pointer-events-none will-change-transform"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(56, 189, 248, 0.24) 42%, rgba(255, 255, 255, 0.72) 52%, rgba(59, 130, 246, 0.18) 64%, transparent 100%)',
              mixBlendMode: 'screen',
            }}
          />
        )}

        {/* Smooth horizontal + opacity reveal of the "Duezy" wordmark (static clip, GPU transform) */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, scaleX: 0.88, y: 5 }}
          animate={{ opacity: 1, scaleX: 1, y: 0 }}
          transition={{
            scaleX: {
              duration: prefersReduced ? 0 : 0.52,
              delay: prefersReduced ? 0 : 0.45,
              ease: [0.22, 1, 0.36, 1],
            },
            opacity: {
              duration: prefersReduced ? 0.14 : 0.48,
              delay: prefersReduced ? 0 : 0.45,
              ease: 'easeOut',
            },
            y: {
              duration: prefersReduced ? 0 : 0.5,
              delay: prefersReduced ? 0 : 0.45,
              ease: [0.22, 1, 0.36, 1],
            },
          }}
          className="absolute inset-0 origin-center will-change-transform"
          style={{ clipPath: 'inset(59% 0% 0% 0%)' }}
        >
          <img
            src={duezyLogoNew}
            alt=""
            draggable={false}
            decoding="sync"
            className="h-full w-full object-contain mix-blend-screen"
          />
        </motion.div>
      </div>

      {/* Subtle hairline loading indicator beneath logo, fades out smoothly before exit */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: dissolving ? 0 : 0.85 }}
        transition={{ duration: dissolving ? 0.35 : 0.5, delay: dissolving ? 0 : 0.55, ease: 'easeOut' }}
        className="-mt-6 h-[2px] w-28 overflow-hidden rounded-full bg-white/10"
      >
        {!prefersReduced && (
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '220%' }}
            transition={{ duration: 1.25, repeat: Infinity, ease: [0.4, 0, 0.2, 1] }}
            className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-sky-300/80 to-transparent will-change-transform"
          />
        )}
      </motion.div>
    </motion.div>
  )
}
