export type PastelTone = 'mauve' | 'sage' | 'apricot' | 'lavender' | 'rose'

export type Priority = 'low' | 'medium' | 'high' | 'urgent'

export type AssignmentStatus = 'not_started' | 'in_progress' | 'completed'

export type ThemeMode = 'light' | 'dark' | 'custom'

export interface Subtask {
  id: string
  title: string
  completed: boolean
}

export interface Assignment {
  id: string
  title: string
  description: string
  subjectId: string
  deadlineDate: string // YYYY-MM-DD
  deadlineTime: string // HH:mm
  priority: Priority
  status: AssignmentStatus
  tags: string[]
  subtasks: Subtask[]
  notes: string
  archived: boolean
  createdAt: string
  completedAt?: string
}

export interface Subject {
  id: string
  name: string
  code: string
  instructor: string
  description: string
  color: PastelTone
  credits: number
}

export interface Exam {
  id: string
  title: string
  subjectId: string
  date: string // YYYY-MM-DD
  time: string // HH:mm
  location: string
  topics: string[]
}

export interface StudyNote {
  id: string
  title: string
  content: string
  subjectId: string
  assignmentId?: string
  tags: string[]
  pinned: boolean
  updatedAt: string
}

export interface FocusSession {
  id: string
  subjectId?: string
  assignmentId?: string
  durationMinutes: number
  completedAt: string
  mode: 'focus' | 'break'
}

export type NotificationType = 'deadline' | 'overdue' | 'completed' | 'exam' | 'focus'

export interface NotificationItem {
  id: string
  type: NotificationType
  title: string
  message: string
  timestamp: string
  read: boolean
  relatedRoute?: string
}

export interface ActivityEvent {
  id: string
  label: string
  detail: string
  timestamp: string
  tone: PastelTone
}

export interface UserProfile {
  id: string
  displayName: string
  email: string
  university: string
  semester: string
  dailyFocusGoalMinutes: number
  avatarInitials: string
}

export interface NotificationPreferences {
  deadlineReminders: boolean
  overdueAlerts: boolean
  examCountdowns: boolean
  focusCompletions: boolean
  dailyDigest: boolean
}

export interface UserPreferences {
  theme: ThemeMode
  accentTone: PastelTone
  sidebarCollapsed: boolean
  notifications: NotificationPreferences
}
