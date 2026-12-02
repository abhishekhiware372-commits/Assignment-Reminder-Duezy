import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { useDuezy } from '../../context/DuezyContext'
import { BubbleIcon } from '../bubble/BubbleIcon'
import { Modal } from './Modal'

export function ConfirmDialog() {
  const { confirmDialog, closeConfirm } = useDuezy()
  const [submitting, setSubmitting] = useState(false)

  if (!confirmDialog) return null

  const handleConfirm = async () => {
    setSubmitting(true)
    try {
      await confirmDialog.onConfirm()
    } finally {
      setSubmitting(false)
      closeConfirm()
    }
  }

  return (
    <Modal
      open={Boolean(confirmDialog)}
      onClose={closeConfirm}
      title={confirmDialog.title}
      maxWidthClass="max-w-md"
    >
      <div className="flex items-start gap-4">
        <BubbleIcon
          icon={<AlertTriangle className="w-5 h-5" />}
          tone={confirmDialog.destructive ? 'rose' : 'apricot'}
          size="md"
        />
        <p className="text-sm text-duezy-espresso dark:text-duezy-cream/80 leading-relaxed pt-1">
          {confirmDialog.message}
        </p>
      </div>
      <div className="flex items-center justify-end gap-3 mt-6">
        <button
          type="button"
          onClick={closeConfirm}
          className="px-4 py-2 rounded-xl text-sm font-medium text-duezy-espresso dark:text-duezy-cream/80 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={submitting}
          onClick={handleConfirm}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            confirmDialog.destructive
              ? 'bg-duezy-rose text-duezy-black hover:brightness-95'
              : 'bg-duezy-black text-duezy-cream dark:bg-duezy-cream dark:text-duezy-black hover:opacity-90'
          }`}
        >
          {submitting ? 'Working...' : (confirmDialog.confirmLabel ?? 'Confirm')}
        </button>
      </div>
    </Modal>
  )
}
