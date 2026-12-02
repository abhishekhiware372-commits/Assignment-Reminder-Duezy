import {
  INITIAL_ACTIVITY,
  INITIAL_ASSIGNMENTS,
  INITIAL_EXAMS,
  INITIAL_FOCUS_SESSIONS,
  INITIAL_NOTES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PREFERENCES,
  INITIAL_PROFILE,
  INITIAL_SUBJECTS,
} from '../data/mockData'
import {
  ActivityEvent,
  Assignment,
  Exam,
  FocusSession,
  NotificationItem,
  StudyNote,
  Subject,
  UserPreferences,
  UserProfile,
} from '../types/duezy'

/**
 * Clean service abstraction layer.
 * Currently backed by in-memory mock state so replacing individual methods
 * with Supabase queries (e.g., `supabase.from('assignments')...`) requires
 * zero UI rewrites.
 */
export interface DuezySnapshot {
  assignments: Assignment[]
  subjects: Subject[]
  exams: Exam[]
  notes: StudyNote[]
  focusSessions: FocusSession[]
  notifications: NotificationItem[]
  activities: ActivityEvent[]
  profile: UserProfile
  preferences: UserPreferences
}

let db: DuezySnapshot = {
  assignments: structuredClone(INITIAL_ASSIGNMENTS),
  subjects: structuredClone(INITIAL_SUBJECTS),
  exams: structuredClone(INITIAL_EXAMS),
  notes: structuredClone(INITIAL_NOTES),
  focusSessions: structuredClone(INITIAL_FOCUS_SESSIONS),
  notifications: structuredClone(INITIAL_NOTIFICATIONS),
  activities: structuredClone(INITIAL_ACTIVITY),
  profile: structuredClone(INITIAL_PROFILE),
  preferences: structuredClone(INITIAL_PREFERENCES),
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export const duezyService = {
  async fetchBootstrap(): Promise<DuezySnapshot> {
    // Simulated brief async boundary for realistic loading handling
    await new Promise((resolve) => setTimeout(resolve, 140))
    return structuredClone(db)
  },

  async createAssignment(input: Omit<Assignment, 'id' | 'createdAt'>): Promise<Assignment> {
    const created: Assignment = {
      ...input,
      id: generateId('task'),
      createdAt: new Date().toISOString().slice(0, 10),
    }
    db.assignments = [created, ...db.assignments]
    return structuredClone(created)
  },

  async updateAssignment(id: string, patch: Partial<Assignment>): Promise<Assignment> {
    let updated: Assignment | null = null
    db.assignments = db.assignments.map((item) => {
      if (item.id !== id) return item
      updated = { ...item, ...patch }
      return updated
    })
    if (!updated) throw new Error(`Assignment ${id} not found`)
    return structuredClone(updated)
  },

  async deleteAssignment(id: string): Promise<void> {
    db.assignments = db.assignments.filter((item) => item.id !== id)
  },

  async createSubject(input: Omit<Subject, 'id'>): Promise<Subject> {
    const created: Subject = { ...input, id: generateId('subj') }
    db.subjects = [...db.subjects, created]
    return structuredClone(created)
  },

  async updateSubject(id: string, patch: Partial<Subject>): Promise<Subject> {
    let updated: Subject | null = null
    db.subjects = db.subjects.map((subj) => {
      if (subj.id !== id) return subj
      updated = { ...subj, ...patch }
      return updated
    })
    if (!updated) throw new Error(`Subject ${id} not found`)
    return structuredClone(updated)
  },

  async deleteSubject(id: string): Promise<void> {
    db.subjects = db.subjects.filter((subj) => subj.id !== id)
  },

  async createNote(input: Omit<StudyNote, 'id' | 'updatedAt'>): Promise<StudyNote> {
    const created: StudyNote = {
      ...input,
      id: generateId('note'),
      updatedAt: new Date().toISOString(),
    }
    db.notes = [created, ...db.notes]
    return structuredClone(created)
  },

  async updateNote(id: string, patch: Partial<StudyNote>): Promise<StudyNote> {
    let updated: StudyNote | null = null
    db.notes = db.notes.map((note) => {
      if (note.id !== id) return note
      updated = { ...note, ...patch, updatedAt: new Date().toISOString() }
      return updated
    })
    if (!updated) throw new Error(`Note ${id} not found`)
    return structuredClone(updated)
  },

  async deleteNote(id: string): Promise<void> {
    db.notes = db.notes.filter((note) => note.id !== id)
  },

  async logFocusSession(input: Omit<FocusSession, 'id' | 'completedAt'>): Promise<FocusSession> {
    const created: FocusSession = {
      ...input,
      id: generateId('focus'),
      completedAt: new Date().toISOString().slice(0, 10),
    }
    db.focusSessions = [created, ...db.focusSessions]
    return structuredClone(created)
  },

  async markNotificationRead(id: string): Promise<void> {
    db.notifications = db.notifications.map((n) => (n.id === id ? { ...n, read: true } : n))
  },

  async markAllNotificationsRead(): Promise<void> {
    db.notifications = db.notifications.map((n) => ({ ...n, read: true }))
  },

  async addNotification(item: Omit<NotificationItem, 'id' | 'timestamp'>): Promise<NotificationItem> {
    const created: NotificationItem = {
      ...item,
      id: generateId('notif'),
      timestamp: new Date().toISOString(),
    }
    db.notifications = [created, ...db.notifications]
    return structuredClone(created)
  },

  async addActivity(item: Omit<ActivityEvent, 'id' | 'timestamp'>): Promise<ActivityEvent> {
    const created: ActivityEvent = {
      ...item,
      id: generateId('act'),
      timestamp: new Date().toISOString(),
    }
    db.activities = [created, ...db.activities].slice(0, 15)
    return structuredClone(created)
  },

  async updateProfile(patch: Partial<UserProfile>): Promise<UserProfile> {
    db.profile = { ...db.profile, ...patch }
    return structuredClone(db.profile)
  },

  async updatePreferences(patch: Partial<UserPreferences>): Promise<UserPreferences> {
    db.preferences = {
      ...db.preferences,
      ...patch,
      notifications: {
        ...db.preferences.notifications,
        ...(patch.notifications ?? {}),
      },
    }
    return structuredClone(db.preferences)
  },
}
