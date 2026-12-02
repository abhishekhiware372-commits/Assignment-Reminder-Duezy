import { useState } from 'react'
import { Bell, Play, Save, User } from 'lucide-react'
import { useDuezy } from '../context/DuezyContext'

export default function SettingsPage() {
  const { profile, preferences, updateProfile, updatePreferences, pushToast } = useDuezy()

  const [displayName, setDisplayName] = useState(profile.displayName)
  const [email, setEmail] = useState(profile.email)
  const [dailyGoal, setDailyGoal] = useState(profile.dailyFocusGoalMinutes)

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    const initials = displayName
      .trim()
      .split(/\s+/)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('')
      .slice(0, 2)
    await updateProfile({
      displayName: displayName.trim() || profile.displayName,
      email: email.trim() || profile.email,
      dailyFocusGoalMinutes: Number(dailyGoal) || 90,
      avatarInitials: initials || profile.avatarInitials,
    })
    pushToast({ title: 'Profile updated', description: 'Your changes have been saved.', tone: 'sage' })
  }

  const toggleNotif = async (key: keyof typeof preferences.notifications) => {
    await updatePreferences({
      notifications: {
        ...preferences.notifications,
        [key]: !preferences.notifications[key],
      },
    })
  }

  const replayIntro = () => {
    try {
      sessionStorage.removeItem('duezy_intro_seen_v1')
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event('duezy:replay-intro'))
  }

  const notifItems: { key: keyof typeof preferences.notifications; label: string; desc: string }[] = [
    { key: 'deadlineReminders', label: 'Deadline Reminders', desc: 'Get notified before assignments are due.' },
    { key: 'overdueAlerts', label: 'Overdue Alerts', desc: 'Highlight missed deadlines in your feed.' },
    { key: 'examCountdowns', label: 'Exam Countdowns', desc: 'Track upcoming exam milestones.' },
    { key: 'focusCompletions', label: 'Focus Completions', desc: 'Toast alerts when a study block finishes.' },
  ]

  return (
    <div className="space-y-6 pt-1 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Settings
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Personalize your Duezy workspace, profile and notifications.
          </p>
        </div>

        <button
          type="button"
          onClick={replayIntro}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full duezy-glass text-xs font-medium text-sky-300 hover:text-white self-start sm:self-auto"
        >
          <Play className="w-3.5 h-3.5" />
          Replay Intro Animation
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Profile Card */}
        <form onSubmit={handleSaveProfile} className="duezy-glass animate-float-a rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2.5 text-white font-semibold text-sm">
            <User className="w-4 h-4 text-sky-400" />
            <span>Profile</span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#070D19]/90 border border-blue-500/20 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#070D19]/90 border border-blue-500/20 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Daily Focus Goal (minutes)</label>
              <input
                type="number"
                min={15}
                max={480}
                value={dailyGoal}
                onChange={(e) => setDailyGoal(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl bg-[#070D19]/90 border border-blue-500/20 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium shadow-[0_0_20px_rgba(37,99,235,0.45)] transition-all active:scale-95"
          >
            <Save className="w-3.5 h-3.5" />
            Save Profile
          </button>
        </form>

        {/* Notifications Card */}
        <div className="duezy-glass animate-float-b rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2.5 text-white font-semibold text-sm">
            <Bell className="w-4 h-4 text-sky-400" />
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
                    <p className="text-sm font-medium text-slate-100">{item.label}</p>
                    <p className="text-xs text-slate-400">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => toggleNotif(item.key)}
                    className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                      enabled ? 'bg-blue-600' : 'bg-slate-700'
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
    </div>
  )
}
