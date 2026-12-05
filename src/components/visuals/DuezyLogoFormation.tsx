import { motion, useReducedMotion } from 'framer-motion'
import duezyLogoNew from '../../assets/duezy-logo-new.png'

interface DuezyLogoFormationProps {
  dissolving: boolean
}

/**
 * Cinematic logo reveal for IntroSequence:
 * - Scales smoothly from 0.85 -> 1 with soft radial glow and gentle light sweep.
 * - Shows a subtle hairline loading sweep beneath the wordmark.
 * - Gently settles glow and fades out seamlessly into the dashboard.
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
      className="relative flex flex-col items-center justify-center pointer-events-none select-none"
      style={{ width: 'min(82vw, 420px)' }}
      role="img"
      aria-label="Duezy official logo"
    >
      {/* Very soft GPU-friendly ambient glow that settles and fades on completion */}
      <motion.div
        className="absolute inset-[14%] rounded-full blur-2xl pointer-events-none"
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
        {/* Emblem reveal (top 59% of official asset) */}
        <motion.img
          src={duezyLogoNew}
          alt="Duezy"
          draggable={false}
          initial={
            prefersReduced
              ? false
              : { opacity: 0, scale: 0.92, clipPath: 'inset(0% 0% 41% 0%)' }
          }
          animate={{ opacity: 1, scale: 1, clipPath: 'inset(0% 0% 41% 0%)' }}
          transition={{
            opacity: { duration: prefersReduced ? 0.14 : 0.58, ease: [0.22, 1, 0.36, 1] },
            scale: { duration: prefersReduced ? 0 : 0.78, ease: [0.22, 1, 0.36, 1] },
          }}
          className="absolute inset-0 h-full w-full object-contain mix-blend-screen"
        />

        {/* Subtle checkmark highlight reveal */}
        {!prefersReduced && !dissolving && (
          <motion.img
            src={duezyLogoNew}
            alt=""
            draggable={false}
            initial={{ clipPath: 'inset(22% 62% 42% 34%)', opacity: 0.9 }}
            animate={{ clipPath: 'inset(18% 24% 41% 34%)', opacity: 1 }}
            transition={{
              duration: 0.64,
              delay: 0.18,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute inset-0 h-full w-full object-contain mix-blend-screen brightness-110"
          />
        )}

        {/* Gentle diagonal light sweep across the logo */}
        {!prefersReduced && !dissolving && (
          <motion.div
            initial={{ x: '-140%', y: '10%', opacity: 0 }}
            animate={{ x: '260%', y: '-18%', opacity: [0, 0.55, 0] }}
            transition={{ duration: 0.68, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-0 top-[18%] h-[42%] w-[26%] rotate-[22deg] pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(56, 189, 248, 0.24) 42%, rgba(255, 255, 255, 0.72) 52%, rgba(59, 130, 246, 0.18) 64%, transparent 100%)',
              mixBlendMode: 'screen',
            }}
          />
        )}

        {/* Smooth horizontal + opacity reveal of the "Duezy" wordmark (bottom 41%) */}
        <motion.img
          src={duezyLogoNew}
          alt=""
          draggable={false}
          initial={
            prefersReduced
              ? false
              : { clipPath: 'inset(59% 46% 0% 46%)', opacity: 0, y: 5 }
          }
          animate={{ clipPath: 'inset(59% 0% 0% 0%)', opacity: 1, y: 0 }}
          transition={{
            clipPath: {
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
          className="absolute inset-0 h-full w-full object-contain mix-blend-screen"
        />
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
            className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-sky-300/80 to-transparent"
          />
        )}
      </motion.div>
    </motion.div>
  )
}
