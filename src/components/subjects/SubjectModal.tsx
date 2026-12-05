
import React, { useState, useEffect, useRef } from 'react'
import { Modal } from '../ui/Modal'
import { PastelTone } from '../../types/duezy'
import { BubbleButton } from '../bubble/BubbleButton'
import { Plus, Edit2 } from 'lucide-react'
import { useDuezy } from '../../context/DuezyContext'
import { PASTEL_TOKENS } from '../../constants/theme'

interface SubjectModalProps {
  open: boolean
  onClose: () => void
  editingSubjectId?: string | null
  defaultValues?: {
    name?: string
    code?: string
    instructor?: string
    description?: string
    color?: PastelTone
  }
}

export function SubjectModal({
  open,
  onClose,
  editingSubjectId = null,
  defaultValues = {},
}: SubjectModalProps) {
  const { createSubject, updateSubject, subjects, pushToast } = useDuezy()

  const isEdit = Boolean(editingSubjectId)
  const existing = subjects.find((s) => s.id === editingSubjectId)

  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [instructor, setInstructor] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState<PastelTone>('mauve')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submissionInProgress = useRef(false)

  useEffect(() => {
    if (isEdit && existing) {
      setName(existing.name)
      setCode(existing.code)
      setInstructor(existing.instructor)
      setDescription(existing.description)
      setColor(existing.color as PastelTone)
    } else {
      setName(defaultValues.name ?? '')
      setCode(defaultValues.code ?? '')
      setInstructor(defaultValues.instructor ?? '')
      setDescription(defaultValues.description ?? '')
      setColor(defaultValues.color ?? 'mauve')
    }

    setError('')
  }, [
    open,
    isEdit,
    existing,
    defaultValues.name,
    defaultValues.code,
    defaultValues.instructor,
    defaultValues.description,
    defaultValues.color,
  ])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submissionInProgress.current) return

    if (!name.trim()) {
      setError('Subject name is required')
      return
    }

    setError('')
    submissionInProgress.current = true
    setIsSubmitting(true)

    try {
      if (isEdit && editingSubjectId) {
        await updateSubject(editingSubjectId, {
          name: name.trim(),
          code: code.trim(),
          instructor: instructor.trim(),
          description: description.trim(),
          color,
        })

        pushToast({
          title: 'Subject updated',
          description: name,
          tone: 'lavender',
        })
      } else {
        await createSubject({
          name: name.trim(),
          code: code.trim(),
          instructor: instructor.trim(),
          description: description.trim(),
          color,
          credits: 3,
        })

        pushToast({
          title: 'Subject created',
          description: name,
          tone: 'mauve',
        })
      }

      onClose()
    } catch (err: unknown) {
      console.error('Subject creation/update error:', err)

      let message = 'Unknown error occurred.'

      if (err instanceof Error) {
        message = err.message
      } else if (
        typeof err === 'object' &&
        err !== null &&
        'message' in err
      ) {
        message = String(err.message)
      }

      setError(`Failed to save subject: ${message}`)
    } finally {
      submissionInProgress.current = false
      setIsSubmitting(false)
    }
  }

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-duezy-charcoal border border-black/10 dark:border-white/10 text-sm text-duezy-black dark:text-duezy-cream placeholder:text-duezy-espresso/45 dark:placeholder:text-duezy-cream/35 focus:outline-none focus:ring-2 focus:ring-duezy-black/30 dark:focus:ring-duezy-cream/30'

  const pastelOptions: PastelTone[] = [
    'mauve',
    'sage',
    'apricot',
    'lavender',
    'rose',
  ]

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!isSubmitting) onClose()
      }}
      title={isEdit ? 'Edit Subject' : 'New Subject'}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="px-3.5 py-2.5 rounded-xl bg-duezy-rose/30 border border-duezy-rose text-xs font-medium text-duezy-black dark:text-duezy-cream break-words">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase text-duezy-espresso/70 dark:text-duezy-cream/60 mb-1.5">
            Name *
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
            placeholder="e.g., Calculus I"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-duezy-espresso/70 dark:text-duezy-cream/60 mb-1.5">
            Code
          </label>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className={inputClass}
            placeholder="e.g., MATH101"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-duezy-espresso/70 dark:text-duezy-cream/60 mb-1.5">
            Instructor
          </label>
          <input
            value={instructor}
            onChange={(e) => setInstructor(e.target.value)}
            className={inputClass}
            placeholder="e.g., Prof. Newton"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-duezy-espresso/70 dark:text-duezy-cream/60 mb-1.5">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
            rows={3}
            placeholder="Optional description"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-duezy-espresso/70 dark:text-duezy-cream/60 mb-1.5">
            Colour
          </label>

          <div className="grid grid-cols-5 gap-2 mt-1">
            {pastelOptions.map((tone) => (
              <button
                key={tone}
                type="button"
                onClick={() => setColor(tone)}
                className={`p-2 rounded-xl border-2 ${
                  color === tone
                    ? 'border-duezy-black'
                    : 'border-transparent'
                }`}
                style={{ backgroundColor: PASTEL_TOKENS[tone].hex }}
              >
                {tone}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <BubbleButton
            icon={<Edit2 className="w-4 h-4" />}
            label="Cancel"
            tone="ink"
            onClick={() => {
              if (!isSubmitting) onClose()
            }}
            disabled={isSubmitting}
          />

          <BubbleButton
            icon={<Plus className="w-4 h-4" />}
            label={isSubmitting ? 'Saving…' : isEdit ? 'Update' : 'Create'}
            tone="mauve"
            type="submit"
            disabled={isSubmitting}
          />
        </div>
      </form>
    </Modal>
  )
}
