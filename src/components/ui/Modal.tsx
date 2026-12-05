import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { BubbleButton } from '../bubble/BubbleButton'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: React.ReactNode
  maxWidthClass?: string
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-xl',
}: ModalProps) {
  const prefersReduced = useReducedMotion()

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  return createPortal((
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="duezy-modal-backdrop fixed inset-0 bg-duezy-black/45 dark:bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className={`relative z-10 w-full ${maxWidthClass} max-h-[calc(100dvh-1.5rem)] min-h-0 flex flex-col rounded-3xl duezy-glass shadow-2xl overflow-hidden`}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[var(--duezy-border)] shrink-0">
              <div>
                <h2
                  id="modal-title"
                  className="text-xl sm:text-2xl font-semibold text-[var(--duezy-heading)]"
                >
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-[var(--duezy-muted)] mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>
              <BubbleButton
                icon={<X className="w-4 h-4" />}
                tone="ink"
                size="sm"
                ariaLabel="Close dialog"
                onClick={onClose}
              />
            </div>
            <div className="p-4 sm:p-6 min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  ), document.body)
}
