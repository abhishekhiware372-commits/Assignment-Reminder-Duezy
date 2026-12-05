
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

import { PASTEL_TOKENS } from '../constants/theme'
import { generateId } from '../services/duezyService'
import { subjectService } from '../services/subjectService'
import { assignmentService } from '../services/assignmentService'
import { focusSessionService } from '../services/focusSessionService'
import { studyNoteService } from '../services/studyNoteService'
import { notificationService } from '../services/notificationService'
import { activityService } from '../services/activityService'
import { profileService } from '../services/profileService'
import { preferencesService } from '../services/preferencesService'
import { examService } from '../services/examService'
import { useAuth } from './AuthContext'

import type {
  ActivityEvent,
  Assignment,
  AssignmentStatus,
  Exam,
  FocusSession,
  NotificationItem,
  PastelTone,
  StudyNote,
  Subject,
  UserPreferences,
  UserProfile,
} from '../types/duezy'

export interface ToastMessage {
  id: string
  title: string
  description?: string
  tone?: PastelTone
}

export interface ConfirmOptions {
  title: string
  message: string
  confirmLabel?: string
  destructive?: boolean
  onConfirm: () => void | Promise<void>
}

interface DuezyContextValue {
  loading: boolean
  dataError: string | null
  subjectLoadError: string | null
  assignmentLoadError: string | null
  focusSessionLoadError: string | null
  notesLoadError: string | null
  assignments: Assignment[]
  subjects: Subject[]
  exams: Exam[]
  notes: StudyNote[]
  focusSessions: FocusSession[]
  notifications: NotificationItem[]
  activities: ActivityEvent[]
  profile: UserProfile
  preferences: UserPreferences
  toasts: ToastMessage[]
  confirmDialog: ConfirmOptions | null
  quickAddOpen: boolean
  quickAddDefaultDate: string | null

  openQuickAdd: (defaultDate?: string) => void
  closeQuickAdd: () => void
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void
  dismissToast: (id: string) => void
  requestConfirm: (options: ConfirmOptions) => void
  closeConfirm: () => void

  createAssignment: (input: Omit<Assignment, 'id' | 'createdAt'>) => Promise<Assignment>
  updateAssignment: (id: string, patch: Partial<Assignment>) => Promise<void>
  deleteAssignment: (id: string) => Promise<void>
  toggleAssignmentComplete: (id: string) => Promise<void>
  toggleArchiveAssignment: (id: string) => Promise<void>
  addSubtask: (assignmentId: string, title: string) => Promise<void>
  toggleSubtask: (assignmentId: string, subtaskId: string) => Promise<void>
  updateSubtaskTitle: (assignmentId: string, subtaskId: string, title: string) => Promise<void>
  deleteSubtask: (assignmentId: string, subtaskId: string) => Promise<void>

  createSubject: (input: Omit<Subject, 'id'>) => Promise<Subject>
  updateSubject: (id: string, patch: Partial<Subject>) => Promise<void>
  deleteSubject: (id: string) => Promise<void>

  createNote: (input: Omit<StudyNote, 'id' | 'updatedAt'>) => Promise<StudyNote>
  updateNote: (id: string, patch: Partial<StudyNote>) => Promise<void>
  deleteNote: (id: string) => Promise<void>

  createExam: (input: Omit<Exam, 'id'>) => Promise<Exam>
  updateExam: (id: string, patch: Partial<Exam>) => Promise<void>
  deleteExam: (id: string) => Promise<void>

  recordFocusSession: (input: Omit<FocusSession, 'id' | 'completedAt'> & { idempotencyKey?: string }) => Promise<void>
  markNotificationRead: (id: string) => Promise<void>
  markAllNotificationsRead: () => Promise<void>
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>
  getSubjectById: (id?: string) => Subject | undefined
  unreadNotificationCount: number
}

const DuezyContext = createContext<DuezyContextValue | undefined>(undefined)

const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  accentTone: 'mauve',
  sidebarCollapsed: false,
  notifications: {
    deadlineReminders: true,
    overdueAlerts: true,
    examCountdowns: true,
    focusCompletions: true,
    dailyDigest: false,
  },
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function createEmptyProfile(
  userId = '',
  email = '',
  displayName = 'Student',
): UserProfile {
  return {
    id: userId,
    displayName,
    email,
    university: '',
    semester: '',
    dailyFocusGoalMinutes: 90,
    avatarInitials: getInitials(displayName) || 'S',
  }
}

function describeLoadError(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String(error.message)
  }
  return String(error || 'Unknown error')
}

export function DuezyProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, loading: authLoading } = useAuth()

  const [loading, setLoading] = useState(true)
  const [dataError, setDataError] = useState<string | null>(null)
  const [subjectLoadError, setSubjectLoadError] = useState<string | null>(null)
  const [assignmentLoadError, setAssignmentLoadError] = useState<string | null>(null)
  const [focusSessionLoadError, setFocusSessionLoadError] = useState<string | null>(null)
  const [notesLoadError, setNotesLoadError] = useState<string | null>(null)
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null)

  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [exams, setExams] = useState<Exam[]>([])
  const [notes, setNotes] = useState<StudyNote[]>([])
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([])
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [activities, setActivities] = useState<ActivityEvent[]>([])

  const [profile, setProfile] = useState<UserProfile>(() =>
    createEmptyProfile(),
  )

  const [preferences, setPreferences] =
    useState<UserPreferences>(DEFAULT_PREFERENCES)

  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [confirmDialog, setConfirmDialog] =
    useState<ConfirmOptions | null>(null)

  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [quickAddDefaultDate, setQuickAddDefaultDate] =
    useState<string | null>(null)

  // Load every authenticated user's persisted data before exposing the workspace.
  useEffect(() => {
    let active = true

    async function loadUserData() {
      if (authLoading) {
        setLoading(true)
        return
      }

      if (!user) {
        setAssignments([])
        setSubjects([])
        setExams([])
        setNotes([])
        setFocusSessions([])
        setNotifications([])
        setActivities([])
        setProfile(createEmptyProfile())
        setPreferences(DEFAULT_PREFERENCES)
        setDataError(null)
        setSubjectLoadError(null)
        setAssignmentLoadError(null)
        setFocusSessionLoadError(null)
        setNotesLoadError(null)
        setLoadedUserId(null)
        setLoading(false)
        return
      }

      setLoading(true)
      setDataError(null)
      setSubjectLoadError(null)
      setAssignmentLoadError(null)
      setFocusSessionLoadError(null)
      setNotesLoadError(null)
      setLoadedUserId((current) => current === user.id ? current : null)

      // Never retain another account's in-memory data while switching users.
      // Same-user refreshes keep the last successful data visible until fetch settles.
      if (loadedUserId !== null && loadedUserId !== user.id) {
        setAssignments([])
        setSubjects([])
        setExams([])
        setNotes([])
        setFocusSessions([])
        setNotifications([])
        setActivities([])
      }

      const email = user.email ?? ''
      const metadataName = user.user_metadata?.display_name

      const displayName =
        typeof metadataName === 'string' && metadataName.trim()
          ? metadataName.trim()
          : email.split('@')[0] || 'Student'

      const fallbackProfile = createEmptyProfile(user.id, email, displayName)
      if (loadedUserId !== user.id) {
        setProfile(fallbackProfile)
        setPreferences(DEFAULT_PREFERENCES)
      }

      const results = await Promise.allSettled([
        subjectService.getAll(), assignmentService.getAll(), focusSessionService.getAll(),
        examService.getAll(), studyNoteService.getAll(), notificationService.getAll(),
        activityService.getAll(), profileService.load(user), preferencesService.load(),
      ])

      if (!active) return
      const labels = ['Subjects', 'Assignments', 'Focus sessions', 'Exams', 'Notes', 'Notifications', 'Activity', 'Profile', 'Preferences']
      const errors: string[] = []
      const apply = <T,>(index: number, setter: React.Dispatch<React.SetStateAction<T>>, label: string) => {
        const result = results[index]
        if (result.status === 'fulfilled') setter(result.value as T)
        else {
          const message = describeLoadError(result.reason)
          errors.push(`${label}: ${message}`)
          console.error(`[Duezy] Unable to load ${label.toLowerCase()}:`, result.reason)
          if (index === 0) setSubjectLoadError(message)
          if (index === 1) setAssignmentLoadError(message)
          if (index === 2) setFocusSessionLoadError(message)
          if (index === 4) setNotesLoadError(message)
        }
      }
      apply(0, setSubjects, labels[0])
      apply(1, setAssignments, labels[1])
      apply(2, setFocusSessions, labels[2])
      apply(3, setExams, labels[3])
      apply(4, setNotes, labels[4])
      apply(5, setNotifications, labels[5])
      apply(6, setActivities, labels[6])
      apply(7, setProfile, labels[7])
      apply(8, setPreferences, labels[8])
      setDataError(errors.length > 0 ? errors.join(' · ') : null)
      setLoadedUserId(user.id)
      setLoading(false)
    }

    void loadUserData()

    return () => {
      active = false
    }
  }, [authLoading, user?.id, user?.email])

  // Sync theme and accent CSS variables.
  useEffect(() => {
    const root = document.documentElement

    if (preferences.theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }

    const token = PASTEL_TOKENS[preferences.accentTone]

    root.style.setProperty('--duezy-accent', token.hex)
    root.style.setProperty('--duezy-accent-deep', token.deepHex)
  }, [preferences.theme, preferences.accentTone])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = generateId('toast')

      setToasts((prev) => [...prev, { ...toast, id }])

      setTimeout(() => {
        dismissToast(id)
      }, 3600)
    },
    [dismissToast],
  )

  const openQuickAdd = useCallback((defaultDate?: string) => {
    setQuickAddDefaultDate(defaultDate ?? null)
    setQuickAddOpen(true)
  }, [])

  const closeQuickAdd = useCallback(() => {
    setQuickAddOpen(false)
    setQuickAddDefaultDate(null)
  }, [])

  const requestConfirm = useCallback((options: ConfirmOptions) => {
    setConfirmDialog(options)
  }, [])

  const closeConfirm = useCallback(() => {
    setConfirmDialog(null)
  }, [])

  const logActivity = useCallback(
    async (label: string, detail: string, tone: PastelTone) => {
      try {
        const created = await activityService.create(label, detail, tone)
        setActivities((prev) => [created, ...prev].slice(0, 50))
      } catch (error) {
        console.error('[Duezy] Unable to save activity:', error)
        pushToast({ title: 'Could not save activity', description: describeLoadError(error), tone: 'rose' })
      }
    },
    [pushToast],
  )

  const getSubjectById = useCallback(
    (id?: string) => subjects.find((subject) => subject.id === id),
    [subjects],
  )

  // ASSIGNMENTS - Supabase integration

  const createAssignment = useCallback(
    async (input: Omit<Assignment, 'id' | 'createdAt'>) => {
      const created = await assignmentService.create(input)

      setAssignments((prev) => [created, ...prev])

      const subject = subjects.find(
        (item) => item.id === created.subjectId,
      )

      await logActivity(
        'Added assignment',
        created.title,
        subject?.color ?? 'mauve',
      )

      pushToast({
        title: 'Assignment created',
        description: created.title,
        tone: subject?.color ?? 'sage',
      })

      return created
    },
    [logActivity, pushToast, subjects],
  )

  const updateAssignment = useCallback(
    async (id: string, patch: Partial<Assignment>) => {
      const updated = await assignmentService.update(id, patch)

      setAssignments((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      )
    },
    [],
  )

  const deleteAssignment = useCallback(
    async (id: string) => {
      const target = assignments.find((item) => item.id === id)

      await assignmentService.delete(id)

      setAssignments((prev) =>
        prev.filter((item) => item.id !== id),
      )

      if (target) {
        pushToast({
          title: 'Assignment deleted',
          description: target.title,
          tone: 'rose',
        })
      }
    },
    [assignments, pushToast],
  )

  const toggleAssignmentComplete = useCallback(
    async (id: string) => {
      const target = assignments.find((item) => item.id === id)
      if (!target) return

      const nextStatus: AssignmentStatus =
        target.status === 'completed' ? 'in_progress' : 'completed'

      const completedAt =
        nextStatus === 'completed'
          ? new Date().toISOString()
          : undefined

      const updated = await assignmentService.update(id, {
        status: nextStatus,
        completedAt,
      })

      setAssignments((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      )

      if (nextStatus === 'completed') {
        const subject = subjects.find(
          (item) => item.id === target.subjectId,
        )

        await logActivity(
          'Completed assignment',
          target.title,
          'sage',
        )

        try {
          const notification = await notificationService.create({
            type: 'completed', title: 'Assignment Completed',
            message: `${target.title} marked as complete.`, read: false, relatedRoute: '/tasks',
          })
          setNotifications((prev) => [notification, ...prev])
        } catch (error) {
          console.error('[Duezy] Unable to save notification:', error)
          pushToast({ title: 'Could not save notification', description: describeLoadError(error), tone: 'rose' })
        }

        pushToast({
          title: 'Nicely done!',
          description: `"${target.title}" completed.`,
          tone: subject?.color ?? 'sage',
        })
      } else {
        pushToast({
          title: 'Assignment reopened',
          description: target.title,
          tone: 'apricot',
        })
      }
    },
    [assignments, logActivity, pushToast, subjects],
  )

  const toggleArchiveAssignment = useCallback(
    async (id: string) => {
      const target = assignments.find((item) => item.id === id)
      if (!target) return

      const nextArchived = !target.archived

      const updated = await assignmentService.update(id, {
        archived: nextArchived,
      })

      setAssignments((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      )

      pushToast({
        title: nextArchived
          ? 'Assignment archived'
          : 'Restored from archive',
        description: target.title,
        tone: 'lavender',
      })
    },
    [assignments, pushToast],
  )

  const addSubtask = useCallback(
    async (assignmentId: string, title: string) => {
      const target = assignments.find(
        (item) => item.id === assignmentId,
      )

      if (!target || !title.trim()) return

      const nextSubtasks = [
        ...target.subtasks,
        {
          id: generateId('sub'),
          title: title.trim(),
          completed: false,
        },
      ]

      const updated = await assignmentService.update(assignmentId, {
        subtasks: nextSubtasks,
      })

      setAssignments((prev) =>
        prev.map((item) =>
          item.id === assignmentId ? updated : item,
        ),
      )
    },
    [assignments],
  )

  const toggleSubtask = useCallback(
    async (assignmentId: string, subtaskId: string) => {
      const target = assignments.find(
        (item) => item.id === assignmentId,
      )

      if (!target) return

      const nextSubtasks = target.subtasks.map((subtask) =>
        subtask.id === subtaskId
          ? { ...subtask, completed: !subtask.completed }
          : subtask,
      )

      const updated = await assignmentService.update(assignmentId, {
        subtasks: nextSubtasks,
      })

      setAssignments((prev) =>
        prev.map((item) =>
          item.id === assignmentId ? updated : item,
        ),
      )
    },
    [assignments],
  )

  const updateSubtaskTitle = useCallback(
    async (assignmentId: string, subtaskId: string, title: string) => {
      const target = assignments.find(
        (item) => item.id === assignmentId,
      )

      if (!target || !title.trim()) return

      const nextSubtasks = target.subtasks.map((subtask) =>
        subtask.id === subtaskId
          ? { ...subtask, title: title.trim() }
          : subtask,
      )

      const updated = await assignmentService.update(assignmentId, {
        subtasks: nextSubtasks,
      })

      setAssignments((prev) =>
        prev.map((item) =>
          item.id === assignmentId ? updated : item,
        ),
      )
    },
    [assignments],
  )

  const deleteSubtask = useCallback(
    async (assignmentId: string, subtaskId: string) => {
      const target = assignments.find(
        (item) => item.id === assignmentId,
      )

      if (!target) return

      const nextSubtasks = target.subtasks.filter(
        (subtask) => subtask.id !== subtaskId,
      )

      const updated = await assignmentService.update(assignmentId, {
        subtasks: nextSubtasks,
      })

      setAssignments((prev) =>
        prev.map((item) =>
          item.id === assignmentId ? updated : item,
        ),
      )
    },
    [assignments],
  )

  // SUBJECTS - Supabase integration

  const createSubject = useCallback(
    async (input: Omit<Subject, 'id'>) => {
      const created = await subjectService.create(input)

      setSubjects((prev) => [...prev, created])

      pushToast({
        title: 'Subject created',
        description: `${created.code} · ${created.name}`,
        tone: created.color,
      })

      return created
    },
    [pushToast],
  )

  const updateSubject = useCallback(
    async (id: string, patch: Partial<Subject>) => {
      const updated = await subjectService.update(id, patch)

      setSubjects((prev) =>
        prev.map((subject) =>
          subject.id === id ? updated : subject,
        ),
      )

      pushToast({
        title: 'Subject updated',
        description: updated.name,
        tone: updated.color,
      })
    },
    [pushToast],
  )

  const deleteSubject = useCallback(
    async (id: string) => {
      const target = subjects.find(
        (subject) => subject.id === id,
      )

      await subjectService.delete(id)

      setSubjects((prev) =>
        prev.filter((subject) => subject.id !== id),
      )

      if (target) {
        pushToast({
          title: 'Subject removed',
          description: target.name,
          tone: 'rose',
        })
      }
    },
    [pushToast, subjects],
  )

  // NOTES - persisted in the authenticated user's Supabase records.

  const createNote = useCallback(
    async (input: Omit<StudyNote, 'id' | 'updatedAt'>) => {
      const created = await studyNoteService.create(input)

      setNotes((prev) => [created, ...prev].sort((a, b) =>
        Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt),
      ))

      const subject = subjects.find(
        (item) => item.id === created.subjectId,
      )

      await logActivity(
        'Created study note',
        created.title,
        subject?.color ?? 'apricot',
      )

      pushToast({
        title: 'Note saved',
        description: created.title,
        tone: subject?.color ?? 'apricot',
      })

      return created
    },
    [logActivity, pushToast, subjects],
  )

  const updateNote = useCallback(
    async (id: string, patch: Partial<StudyNote>) => {
      const updated = await studyNoteService.update(id, patch)

      setNotes((prev) => prev.map((note) => (note.id === id ? updated : note)).sort((a, b) =>
        Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt),
      ))
    },
    [],
  )

  const deleteNote = useCallback(
    async (id: string) => {
      const target = notes.find((note) => note.id === id)

      await studyNoteService.delete(id)

      setNotes((prev) =>
        prev.filter((note) => note.id !== id),
      )

      if (target) {
        pushToast({
          title: 'Note deleted',
          description: target.title,
          tone: 'rose',
        })
      }
    },
    [notes, pushToast],
  )

  const createExam = useCallback(async (input: Omit<Exam, 'id'>) => {
    const created = await examService.create(input)
    setExams((prev) => [...prev, created].sort((a, b) => a.date.localeCompare(b.date)))
    return created
  }, [])

  const updateExam = useCallback(async (id: string, patch: Partial<Exam>) => {
    const updated = await examService.update(id, patch)
    setExams((prev) => prev.map((exam) => exam.id === id ? updated : exam).sort((a, b) => a.date.localeCompare(b.date)))
  }, [])

  const deleteExam = useCallback(async (id: string) => {
    await examService.delete(id)
    setExams((prev) => prev.filter((exam) => exam.id !== id))
  }, [])

  // FOCUS SESSIONS - Supabase integration

  const recordFocusSession = useCallback(
    async (input: Omit<FocusSession, 'id' | 'completedAt'> & { idempotencyKey?: string }) => {
      try {
        const { session: created, created: wasCreated } = await focusSessionService.create(input)

        setFocusSessions((prev) => prev.some((item) => item.id === created.id) ? prev : [created, ...prev])

        if (wasCreated && input.mode === 'focus') {
          const subject = subjects.find(
            (item) => item.id === input.subjectId,
          )

          await logActivity(
            `Completed ${input.durationMinutes}m Focus Session`,
            subject
              ? `${subject.code} · ${subject.name}`
              : 'Deep Study Session',
            subject?.color ?? 'lavender',
          )

          try {
            const notification = await notificationService.create({
              type: 'focus', title: 'Focus Session Complete',
              message: `You completed ${input.durationMinutes} minutes of focused study.`,
              read: false, relatedRoute: '/analytics',
            })
            setNotifications((prev) => [notification, ...prev])
          } catch (error) {
            console.error('[Duezy] Unable to save notification:', error)
          }
        }
      } catch (error) {
        console.error('[Duezy] Unable to save focus session:', error)

        pushToast({
          title: 'Could not save focus session',
          description: describeLoadError(error),
          tone: 'rose',
        })

        throw error
      }
    },
    [logActivity, subjects, pushToast],
  )

  // NOTIFICATIONS - persisted in Supabase and scoped to the signed-in user.

  const markNotificationRead = useCallback(async (id: string) => {
    await notificationService.markRead(id)

    setNotifications((prev) =>
      prev.map((notification) =>
        notification.id === id
          ? { ...notification, read: true }
          : notification,
      ),
    )
  }, [])

  const markAllNotificationsRead = useCallback(async () => {
    await notificationService.markAllRead()

    setNotifications((prev) =>
      prev.map((notification) => ({
        ...notification,
        read: true,
      })),
    )

    pushToast({
      title: 'All caught up',
      description: 'All notifications marked as read.',
      tone: 'sage',
    })
  }, [pushToast])

  // PROFILE - profile data and auth metadata are saved together.

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const updated = await profileService.update(patch)
      setProfile(updated)

      pushToast({
        title: 'Profile updated',
        description: patch.displayName ?? profile.displayName,
        tone: 'mauve',
      })
    },
    [profile.displayName, pushToast],
  )

  // PREFERENCES - merge and persist each changed preference.

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      const updated = await preferencesService.update(patch)
      setPreferences(updated)
    },
    [],
  )

  const unreadNotificationCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications],
  )

  const ownsLoadedData = Boolean(user && loadedUserId === user.id)

  const value: DuezyContextValue = {
    loading: loading || Boolean(user && !ownsLoadedData),
    dataError,
    subjectLoadError,
    assignmentLoadError,
    focusSessionLoadError,
    notesLoadError,
    assignments: ownsLoadedData ? assignments : [],
    subjects: ownsLoadedData ? subjects : [],
    exams: ownsLoadedData ? exams : [],
    notes: ownsLoadedData ? notes : [],
    focusSessions: ownsLoadedData ? focusSessions : [],
    notifications: ownsLoadedData ? notifications : [],
    activities: ownsLoadedData ? activities : [],
    profile: ownsLoadedData
      ? profile
      : createEmptyProfile(
          user?.id ?? '',
          user?.email ?? '',
          typeof user?.user_metadata?.display_name === 'string'
            ? user.user_metadata.display_name
            : user?.email?.split('@')[0] || 'Student',
        ),
    preferences,
    toasts,
    confirmDialog,
    quickAddOpen,
    quickAddDefaultDate,
    openQuickAdd,
    closeQuickAdd,
    pushToast,
    dismissToast,
    requestConfirm,
    closeConfirm,
    createAssignment,
    updateAssignment,
    deleteAssignment,
    toggleAssignmentComplete,
    toggleArchiveAssignment,
    addSubtask,
    toggleSubtask,
    updateSubtaskTitle,
    deleteSubtask,
    createSubject,
    updateSubject,
    deleteSubject,
    createNote,
    updateNote,
    deleteNote,
    createExam,
    updateExam,
    deleteExam,
    recordFocusSession,
    markNotificationRead,
    markAllNotificationsRead,
    updateProfile,
    updatePreferences,
    getSubjectById,
    unreadNotificationCount,
  }

  return (
    <DuezyContext.Provider value={value}>
      {children}
    </DuezyContext.Provider>
  )
}

export function useDuezy() {
  const context = useContext(DuezyContext)

  if (!context) {
    throw new Error('useDuezy must be used inside DuezyProvider')
  }

  return context
}
