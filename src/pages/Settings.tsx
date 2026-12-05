import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Bell, Check, Loader2, Moon, Palette, Play, Save, Sun, Trash2, User } from 'lucide-react'
import { useDuezy } from '../context/DuezyContext'
import { Modal } from '../components/ui/Modal'
import { accountDeletionService } from '../services/accountDeletionService'
import type { PastelTone, ThemeMode } from '../types/duezy'

const THEME_OPTIONS: {
  id: 'panda' | 'sage' | 'lavender'
  tone: PastelTone
  name: string
  subtitle: string
  swatches: [string, string, string]
}[] = [
  {
    id: 'panda',
    tone: 'mauve',
    name: 'Panda',
    subtitle: 'Warm ivory, crisp white, charcoal & muted lavender',
    swatches: ['#F5F2EC', '#242424', '#B8A8D9'],
  },
  {
    id: 'sage',
    tone: 'sage',
    name: 'Sage',
    subtitle: 'Soft cream, botanical sage & grounded olive',
    swatches: ['#F4F5EF', '#222823', '#9DB89A'],
  },
  {
    id: 'lavender',
    tone: 'lavender',
    name: 'Lavender',
    subtitle: 'Airy off-white, soft violet & deep plum',
    swatches: ['#F6F4FA', '#745CA8', '#B8A8D9'],
  },
]

export default function SettingsPage() {
  const { profile, preferences, updateProfile, updatePreferences, pushToast } = useDuezy()
  const navigate = useNavigate()

  const [displayName, setDisplayName] = useState(profile.displayName)
  const [email, setEmail] = useState(profile.email)
  const [dailyGoal, setDailyGoal] = useState(profile.dailyFocusGoalMinutes)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deleteConfirmation, setDeleteConfirmation] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const deletionInFlight = useRef(false)

  useEffect(() => {
    setDisplayName(profile.displayName)
    setEmail(profile.email)
    setDailyGoal(profile.dailyFocusGoalMinutes)
  }, [profile.displayName, profile.email, profile.dailyFocusGoalMinutes])

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    const initials = displayName
      .trim()
      .split(/\s+/)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('')
      .slice(0, 2)
    try {
      await updateProfile({
        displayName: displayName.trim() || profile.displayName,
        email: email.trim() || profile.email,
        dailyFocusGoalMinutes: Number(dailyGoal) || 90,
        avatarInitials: initials || profile.avatarInitials,
      })
      pushToast({ title: 'Profile updated', description: 'Your changes have been saved.', tone: 'sage' })
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save profile changes.')
    } finally { setSaving(false) }
  }

  const toggleNotif = async (key: keyof typeof preferences.notifications) => {
    try {
      await updatePreferences({ notifications: { ...preferences.notifications, [key]: !preferences.notifications[key] } })
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save preferences.')
    }
  }

  const replayIntro = () => {
    try {
      sessionStorage.removeItem('duezy_intro_seen_v1')
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event('duezy:replay-intro'))
  }

  const openDeleteModal = () => {
    setDeleteConfirmation('')
    setDeletePassword('')
    setDeleteError('')
    setDeleteModalOpen(true)
  }

  const closeDeleteModal = () => {
    if (deletionInFlight.current) return
    setDeleteModalOpen(false)
    setDeleteConfirmation('')
    setDeletePassword('')
    setDeleteError('')
  }

  const handleDeleteAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (deletionInFlight.current || deleteConfirmation !== 'DELETE' || !deletePassword) return
    deletionInFlight.current = true
    setDeleting(true)
    setDeleteError('')
    try {
      const result = await accountDeletionService.deleteCurrentAccount(deletePassword, deleteConfirmation)
      navigate('/signin', {
        replace: true,
        state: {
          accountDeleted: true,
          storageCleanupComplete: result.storageCleanupComplete,
          localStateCleared: result.localStateCleared,
        },
      })
    } catch (deleteFailure) {
      setDeleteError(deleteFailure instanceof Error ? deleteFailure.message : 'Unable to delete your account. Please try again.')
      deletionInFlight.current = false
      setDeleting(false)
    }
  }

  const notifItems: { key: keyof typeof preferences.notifications; label: string; desc: string }[] = [
    { key: 'deadlineReminders', label: 'Deadline Reminders', desc: 'Get notified before assignments are due.' },
    { key: 'overdueAlerts', label: 'Overdue Alerts', desc: 'Highlight missed deadlines in your feed.' },
    { key: 'examCountdowns', label: 'Exam Countdowns', desc: 'Track upcoming exam milestones.' },
    { key: 'focusCompletions', label: 'Focus Completions', desc: 'Toast alerts when a study block finishes.' },
  ]

  const activeThemeId =
    preferences.accentTone === 'sage'
      ? 'sage'
      : preferences.accentTone === 'lavender'
        ? 'lavender'
        : 'panda'

  const handleSelectTheme = async (tone: PastelTone, name: string) => {
    try {
      await updatePreferences({ accentTone: tone })
      pushToast({ title: `${name} theme applied`, description: 'Saved to your preferences.', tone })
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save theme preference.')
    }
  }

  const handleSelectMode = async (mode: ThemeMode) => {
    try {
      await updatePreferences({ theme: mode })
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save appearance mode.')
    }
  }

  return (
    <div className="space-y-6 pt-1 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--duezy-heading)]">
            Settings
          </h1>
          <p className="text-sm text-[var(--duezy-muted)] mt-0.5">
            Personalize your Duezy workspace, theme, profile and notifications.
          </p>
        </div>

        <button
          type="button"
          onClick={replayIntro}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full duezy-glass text-xs font-medium text-[var(--duezy-accent-strong)] hover:text-[var(--duezy-heading)] self-start sm:self-auto"
        >
          <Play className="w-3.5 h-3.5" />
          Replay Intro Animation
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {error && (
          <p role="alert" className="md:col-span-2 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-200">
            {error}
          </p>
        )}

        {/* Appearance & Theme Selector */}
        <section className="md:col-span-2 duezy-glass rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[var(--duezy-heading)] font-semibold text-sm">
              <Palette className="w-4 h-4 text-[var(--duezy-accent-strong)]" />
              <span>Appearance &amp; Theme</span>
            </div>

            <div
              role="group"
              aria-label="Color mode"
              className="inline-flex items-center p-1 rounded-full bg-[var(--duezy-surface-soft)] border border-[var(--duezy-border)] self-start sm:self-auto"
            >
              <button
                type="button"
                onClick={() => void handleSelectMode('light')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all ${
                  preferences.theme !== 'dark'
                    ? 'bg-[var(--duezy-heading)] text-[var(--duezy-bg)] shadow-sm'
                    : 'text-[var(--duezy-muted)] hover:text-[var(--duezy-heading)]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => void handleSelectMode('dark')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all ${
                  preferences.theme === 'dark'
                    ? 'bg-[var(--duezy-heading)] text-[var(--duezy-bg)] shadow-sm'
                    : 'text-[var(--duezy-muted)] hover:text-[var(--duezy-heading)]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Dark
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {THEME_OPTIONS.map((option) => {
              const selected = activeThemeId === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => void handleSelectTheme(option.tone, option.name)}
                  aria-pressed={selected}
                  className={`text-left rounded-2xl p-4 border transition-all duration-200 ${
                    selected
                      ? 'bg-[var(--duezy-accent-soft)] border-[var(--duezy-accent-strong)] shadow-sm'
                      : 'bg-[var(--duezy-surface-soft)] border-[var(--duezy-border)] hover:border-[var(--duezy-accent)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-1.5">
                      {option.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="w-4 h-4 rounded-full border border-black/15 dark:border-white/20"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    {selected && (
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[var(--duezy-heading)] text-[var(--duezy-bg)]">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[var(--duezy-heading)]">{option.name}</p>
                  <p className="text-xs text-[var(--duezy-muted)] mt-0.5 leading-snug">{option.subtitle}</p>
                </button>
              )
            })}
          </div>
        </section>

        {/* Profile Card */}
        <form onSubmit={handleSaveProfile} className="duezy-glass animate-float-a rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2.5 text-[var(--duezy-heading)] font-semibold text-sm">
            <User className="w-4 h-4 text-[var(--duezy-accent-strong)]" />
            <span>Profile</span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs text-[var(--duezy-muted)] mb-1">Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[var(--duezy-surface-soft)] border border-[var(--duezy-border)] text-sm text-[var(--duezy-text)] focus:outline-none focus:border-[var(--duezy-accent-strong)]"
              />
            </div>

            <div>
              <label className="block text-xs text-[var(--duezy-muted)] mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[var(--duezy-surface-soft)] border border-[var(--duezy-border)] text-sm text-[var(--duezy-text)] focus:outline-none focus:border-[var(--duezy-accent-strong)]"
              />
            </div>

            <div>
              <label className="block text-xs text-[var(--duezy-muted)] mb-1">Daily Focus Goal (minutes)</label>
              <input
                type="number"
                min={15}
                max={480}
                value={dailyGoal}
                onChange={(e) => setDailyGoal(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl bg-[var(--duezy-surface-soft)] border border-[var(--duezy-border)] text-sm text-[var(--duezy-text)] focus:outline-none focus:border-[var(--duezy-accent-strong)]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full duezy-btn-primary text-xs font-medium active:scale-95"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving…' : 'Save Profile'}
          </button>
        </form>

        {/* Notifications Card */}
        <div className="duezy-glass animate-float-b rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2.5 text-[var(--duezy-heading)] font-semibold text-sm">
            <Bell className="w-4 h-4 text-[var(--duezy-accent-strong)]" />
            <span>Notifications</span>
          </div>

          <div className="space-y-3">
            {notifItems.map((item) => {
              const enabled = preferences.notifications[item.key]
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-3 py-1.5"
                >
                  <div>
                    <p className="text-sm font-medium text-[var(--duezy-heading)]">{item.label}</p>
                    <p className="text-xs text-[var(--duezy-muted)]">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => toggleNotif(item.key)}
                    className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                      enabled ? 'bg-[var(--duezy-accent-strong)]' : 'bg-[var(--duezy-border)]'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                        enabled ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <section aria-labelledby="danger-zone-heading" className="rounded-2xl border border-rose-400/25 bg-rose-500/[0.035] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-rose-200">
              <AlertTriangle className="h-4 w-4" />
              <h2 id="danger-zone-heading" className="text-sm font-semibold">Danger Zone</h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Permanently delete your Duezy account and its saved profile, subjects, assignments, exams, study notes, focus sessions, notifications, activity events and preferences. This action cannot be undone.
            </p>
          </div>
          <button
            type="button"
            onClick={openDeleteModal}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-rose-400/45 px-4 py-2.5 text-sm font-medium text-rose-200 transition hover:border-rose-300 hover:bg-rose-400/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            <Trash2 className="h-4 w-4" />
            Delete Account
          </button>
        </div>
      </section>

      <Modal
        open={deleteModalOpen}
        onClose={closeDeleteModal}
        title="Permanently delete account?"
        subtitle="This action cannot be undone."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleDeleteAccount} className="space-y-5">
          <div className="rounded-xl border border-rose-400/25 bg-rose-500/[0.07] p-4 text-sm leading-6 text-slate-200">
            <p>This permanently deletes your account and its profile, subjects, assignments, exams, study notes, focus sessions, notifications, activity events and preferences.</p>
          </div>

          <div>
            <label htmlFor="delete-account-password" className="mb-2 block text-sm font-medium text-slate-200">Confirm your current password</label>
            <input
              id="delete-account-password"
              type="password"
              autoComplete="current-password"
              value={deletePassword}
              onChange={(event) => setDeletePassword(event.target.value)}
              required
              disabled={deleting}
              className="w-full rounded-xl border border-blue-500/20 bg-[#070D19]/90 px-3.5 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-sky-400 disabled:opacity-60"
              placeholder="Current password"
            />
            <p className="mt-1.5 text-xs text-slate-500">Your password is checked with Supabase Auth and is never saved.</p>
          </div>

          <div>
            <label htmlFor="delete-account-confirmation" className="mb-2 block text-sm font-medium text-slate-200">Type <span className="font-bold text-rose-300">DELETE</span> to confirm</label>
            <input
              id="delete-account-confirmation"
              value={deleteConfirmation}
              onChange={(event) => setDeleteConfirmation(event.target.value)}
              required
              disabled={deleting}
              autoComplete="off"
              className="w-full rounded-xl border border-blue-500/20 bg-[#070D19]/90 px-3.5 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-sky-400 disabled:opacity-60"
              placeholder="DELETE"
            />
          </div>

          {deleteError && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200">{deleteError}</p>}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeDeleteModal} disabled={deleting} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/5 disabled:opacity-50">Cancel</button>
            <button
              type="submit"
              disabled={deleting || deleteConfirmation !== 'DELETE' || !deletePassword}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-400/50 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-100 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              {deleting ? 'Deleting account…' : 'Permanently Delete Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
