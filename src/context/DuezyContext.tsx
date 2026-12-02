import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { PASTEL_TOKENS } from '../constants/theme'
import { duezyService, generateId } from '../services/duezyService'
import {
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
  // Assignment mutations
  createAssignment: (input: Omit<Assignment, 'id' | 'createdAt'>) => Promise<Assignment>
  updateAssignment: (id: string, patch: Partial<Assignment>) => Promise<void>
  deleteAssignment: (id: string) => Promise<void>
  toggleAssignmentComplete: (id: string) => Promise<void>
  toggleArchiveAssignment: (id: string) => Promise<void>
  addSubtask: (assignmentId: string, title: string) => Promise<void>
  toggleSubtask: (assignmentId: string, subtaskId: string) => Promise<void>
  updateSubtaskTitle: (assignmentId: string, subtaskId: string, title: string) => Promise<void>
  deleteSubtask: (assignmentId: string, subtaskId: string) => Promise<void>
  // Subject mutations
  createSubject: (input: Omit<Subject, 'id'>) => Promise<Subject>
  updateSubject: (id: string, patch: Partial<Subject>) => Promise<void>
  deleteSubject: (id: string) => Promise<void>
  // Note mutations
  createNote: (input: Omit<StudyNote, 'id' | 'updatedAt'>) => Promise<StudyNote>
  updateNote: (id: string, patch: Partial<StudyNote>) => Promise<void>
  deleteNote: (id: string) => Promise<void>
  // Focus & Notifications & Settings
  recordFocusSession: (input: Omit<FocusSession, 'id' | 'completedAt'>) => Promise<void>
  markNotificationRead: (id: string) => Promise<void>
  markAllNotificationsRead: () => Promise<void>
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>
  getSubjectById: (id?: string) => Subject | undefined
  unreadNotificationCount: number
}

const DuezyContext = createContext<DuezyContextValue | undefined>(undefined)

export function DuezyProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [exams, setExams] = useState<Exam[]>([])
  const [notes, setNotes] = useState<StudyNote[]>([])
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([])
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [activities, setActivities] = useState<ActivityEvent[]>([])
  const [profile, setProfile] = useState<UserProfile>({
    id: 'user-demo-1',
    displayName: 'Maya Lin',
    email: 'maya.lin@university.edu',
    university: '',
    semester: '',
    dailyFocusGoalMinutes: 90,
    avatarInitials: 'ML',
  })
  const [preferences, setPreferences] = useState<UserPreferences>({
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
  })

  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [confirmDialog, setConfirmDialog] = useState<ConfirmOptions | null>(null)
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [quickAddDefaultDate, setQuickAddDefaultDate] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    duezyService.fetchBootstrap().then((snapshot) => {
      if (!active) return
      setAssignments(snapshot.assignments)
      setSubjects(snapshot.subjects)
      setExams(snapshot.exams)
      setNotes(snapshot.notes)
      setFocusSessions(snapshot.focusSessions)
      setNotifications(snapshot.notifications)
      setActivities(snapshot.activities)
      setProfile(snapshot.profile)
      setPreferences(snapshot.preferences)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  // Sync theme mode & accent CSS variables on <html>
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
    setToasts((prev) => prev.filter((t) => t.id !== id))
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

  const logActivity = useCallback(async (label: string, detail: string, tone: PastelTone) => {
    const created = await duezyService.addActivity({ label, detail, tone })
    setActivities((prev) => [created, ...prev].slice(0, 15))
  }, [])

  const getSubjectById = useCallback(
    (id?: string) => subjects.find((s) => s.id === id),
    [subjects],
  )

  const createAssignment = useCallback(
    async (input: Omit<Assignment, 'id' | 'createdAt'>) => {
      const created = await duezyService.createAssignment(input)
      setAssignments((prev) => [created, ...prev])
      const subj = subjects.find((s) => s.id === created.subjectId)
      await logActivity('Added assignment', created.title, subj?.color ?? 'mauve')
      pushToast({ title: 'Assignment created', description: created.title, tone: subj?.color ?? 'sage' })
      return created
    },
    [logActivity, pushToast, subjects],
  )

  const updateAssignment = useCallback(
    async (id: string, patch: Partial<Assignment>) => {
      const updated = await duezyService.updateAssignment(id, patch)
      setAssignments((prev) => prev.map((a) => (a.id === id ? updated : a)))
    },
    [],
  )

  const deleteAssignment = useCallback(
    async (id: string) => {
      const target = assignments.find((a) => a.id === id)
      await duezyService.deleteAssignment(id)
      setAssignments((prev) => prev.filter((a) => a.id !== id))
      if (target) {
        pushToast({ title: 'Assignment deleted', description: target.title, tone: 'rose' })
      }
    },
    [assignments, pushToast],
  )

  const toggleAssignmentComplete = useCallback(
    async (id: string) => {
      const target = assignments.find((a) => a.id === id)
      if (!target) return
      const nextStatus: AssignmentStatus =
        target.status === 'completed' ? 'in_progress' : 'completed'
      const completedAt =
        nextStatus === 'completed' ? new Date().toISOString().slice(0, 10) : undefined
      const updated = await duezyService.updateAssignment(id, { status: nextStatus, completedAt })
      setAssignments((prev) => prev.map((a) => (a.id === id ? updated : a)))

      if (nextStatus === 'completed') {
        const subj = subjects.find((s) => s.id === target.subjectId)
        await logActivity('Completed assignment', target.title, 'sage')
        const notif = await duezyService.addNotification({
          type: 'completed',
          title: 'Assignment Completed',
          message: `${target.title} marked as complete.`,
          read: false,
          relatedRoute: '/tasks',
        })
        setNotifications((prev) => [notif, ...prev])
        pushToast({
          title: 'Nicely done!',
          description: `"${target.title}" completed.`,
          tone: subj?.color ?? 'sage',
        })
      } else {
        pushToast({ title: 'Assignment reopened', description: target.title, tone: 'apricot' })
      }
    },
    [assignments, logActivity, pushToast, subjects],
  )

  const toggleArchiveAssignment = useCallback(
    async (id: string) => {
      const target = assignments.find((a) => a.id === id)
      if (!target) return
      const nextArchived = !target.archived
      const updated = await duezyService.updateAssignment(id, { archived: nextArchived })
      setAssignments((prev) => prev.map((a) => (a.id === id ? updated : a)))
      pushToast({
        title: nextArchived ? 'Assignment archived' : 'Restored from archive',
        description: target.title,
        tone: 'lavender',
      })
    },
    [assignments, pushToast],
  )

  const addSubtask = useCallback(
    async (assignmentId: string, title: string) => {
      const target = assignments.find((a) => a.id === assignmentId)
      if (!target || !title.trim()) return
      const nextSubtasks = [
        ...target.subtasks,
        { id: generateId('sub'), title: title.trim(), completed: false },
      ]
      const updated = await duezyService.updateAssignment(assignmentId, { subtasks: nextSubtasks })
      setAssignments((prev) => prev.map((a) => (a.id === assignmentId ? updated : a)))
    },
    [assignments],
  )

  const toggleSubtask = useCallback(
    async (assignmentId: string, subtaskId: string) => {
      const target = assignments.find((a) => a.id === assignmentId)
      if (!target) return
      const nextSubtasks = target.subtasks.map((s) =>
        s.id === subtaskId ? { ...s, completed: !s.completed } : s,
      )
      const updated = await duezyService.updateAssignment(assignmentId, { subtasks: nextSubtasks })
      setAssignments((prev) => prev.map((a) => (a.id === assignmentId ? updated : a)))
    },
    [assignments],
  )

  const updateSubtaskTitle = useCallback(
    async (assignmentId: string, subtaskId: string, title: string) => {
      const target = assignments.find((a) => a.id === assignmentId)
      if (!target || !title.trim()) return
      const nextSubtasks = target.subtasks.map((s) =>
        s.id === subtaskId ? { ...s, title: title.trim() } : s,
      )
      const updated = await duezyService.updateAssignment(assignmentId, { subtasks: nextSubtasks })
      setAssignments((prev) => prev.map((a) => (a.id === assignmentId ? updated : a)))
    },
    [assignments],
  )

  const deleteSubtask = useCallback(
    async (assignmentId: string, subtaskId: string) => {
      const target = assignments.find((a) => a.id === assignmentId)
      if (!target) return
      const nextSubtasks = target.subtasks.filter((s) => s.id !== subtaskId)
      const updated = await duezyService.updateAssignment(assignmentId, { subtasks: nextSubtasks })
      setAssignments((prev) => prev.map((a) => (a.id === assignmentId ? updated : a)))
    },
    [assignments],
  )

  const createSubject = useCallback(
    async (input: Omit<Subject, 'id'>) => {
      const created = await duezyService.createSubject(input)
      setSubjects((prev) => [...prev, created])
      pushToast({ title: 'Subject created', description: `${created.code} · ${created.name}`, tone: created.color })
      return created
    },
    [pushToast],
  )

  const updateSubject = useCallback(
    async (id: string, patch: Partial<Subject>) => {
      const updated = await duezyService.updateSubject(id, patch)
      setSubjects((prev) => prev.map((s) => (s.id === id ? updated : s)))
      pushToast({ title: 'Subject updated', description: updated.name, tone: updated.color })
    },
    [pushToast],
  )

  const deleteSubject = useCallback(
    async (id: string) => {
      const target = subjects.find((s) => s.id === id)
      await duezyService.deleteSubject(id)
      setSubjects((prev) => prev.filter((s) => s.id !== id))
      if (target) {
        pushToast({ title: 'Subject removed', description: target.name, tone: 'rose' })
      }
    },
    [pushToast, subjects],
  )

  const createNote = useCallback(
    async (input: Omit<StudyNote, 'id' | 'updatedAt'>) => {
      const created = await duezyService.createNote(input)
      setNotes((prev) => [created, ...prev])
      const subj = subjects.find((s) => s.id === created.subjectId)
      await logActivity('Created study note', created.title, subj?.color ?? 'apricot')
      pushToast({ title: 'Note saved', description: created.title, tone: subj?.color ?? 'apricot' })
      return created
    },
    [logActivity, pushToast, subjects],
  )

  const updateNote = useCallback(async (id: string, patch: Partial<StudyNote>) => {
    const updated = await duezyService.updateNote(id, patch)
    setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)))
  }, [])

  const deleteNote = useCallback(
    async (id: string) => {
      const target = notes.find((n) => n.id === id)
      await duezyService.deleteNote(id)
      setNotes((prev) => prev.filter((n) => n.id !== id))
      if (target) {
        pushToast({ title: 'Note deleted', description: target.title, tone: 'rose' })
      }
    },
    [notes, pushToast],
  )

  const recordFocusSession = useCallback(
    async (input: Omit<FocusSession, 'id' | 'completedAt'>) => {
      const created = await duezyService.logFocusSession(input)
      setFocusSessions((prev) => [created, ...prev])
      if (input.mode === 'focus') {
        const subj = subjects.find((s) => s.id === input.subjectId)
        await logActivity(
          `Completed ${input.durationMinutes}m Focus Session`,
          subj ? `${subj.code} · ${subj.name}` : 'Deep Study Session',
          subj?.color ?? 'lavender',
        )
        const notif = await duezyService.addNotification({
          type: 'focus',
          title: 'Focus Session Complete',
          message: `You completed ${input.durationMinutes} minutes of focused study.`,
          read: false,
          relatedRoute: '/analytics',
        })
        setNotifications((prev) => [notif, ...prev])
      }
    },
    [logActivity, subjects],
  )

  const markNotificationRead = useCallback(async (id: string) => {
    await duezyService.markNotificationRead(id)
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }, [])

  const markAllNotificationsRead = useCallback(async () => {
    await duezyService.markAllNotificationsRead()
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    pushToast({ title: 'All caught up', description: 'All notifications marked as read.', tone: 'sage' })
  }, [pushToast])

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const updated = await duezyService.updateProfile(patch)
      setProfile(updated)
      pushToast({ title: 'Profile updated', description: updated.displayName, tone: 'mauve' })
    },
    [pushToast],
  )

  const updatePreferences = useCallback(async (patch: Partial<UserPreferences>) => {
    const updated = await duezyService.updatePreferences(patch)
    setPreferences(updated)
  }, [])

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  )

  const value: DuezyContextValue = {
    loading,
    assignments,
    subjects,
    exams,
    notes,
    focusSessions,
    notifications,
    activities,
    profile,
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
    recordFocusSession,
    markNotificationRead,
    markAllNotificationsRead,
    updateProfile,
    updatePreferences,
    getSubjectById,
    unreadNotificationCount,
  }

  return <DuezyContext.Provider value={value}>{children}</DuezyContext.Provider>
}

export function useDuezy() {
  const ctx = useContext(DuezyContext)
  if (!ctx) throw new Error('useDuezy must be used inside DuezyProvider')
  return ctx
}
