import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, X } from 'lucide-react'
import { useDuezy } from '../../context/DuezyContext'
import { BubbleIcon } from '../bubble/BubbleIcon'

export function ToastContainer() {
  const { toasts, dismissToast } = useDuezy()
  const prefersReduced = useReducedMotion()

  return (
    <div
      aria-live="polite"
      className="fixed bottom-24 right-4 sm:right-6 z-50 flex flex-col gap-2.5 max-w-xs w-full pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.94 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="pointer-events-auto flex items-center gap-3 p-3.5 rounded-2xl duezy-glass text-[var(--duezy-heading)] shadow-2xl"
          >
            <BubbleIcon
              icon={<Check className="w-3.5 h-3.5" />}
              tone={toast.tone ?? 'sage'}
              size="xs"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold">{toast.title}</div>
              {toast.description && (
                <div className="text-[11px] opacity-75 truncate">{toast.description}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg opacity-65 hover:opacity-100 transition-opacity"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
