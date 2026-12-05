import type { UserPreferences } from '../types/duezy'
import { getAuthenticatedClient } from './serviceUtils'

const DEFAULTS: UserPreferences = {
  theme: 'light', accentTone: 'mauve', sidebarCollapsed: false,
  notifications: { deadlineReminders: true, overdueAlerts: true, examCountdowns: true, focusCompletions: true, dailyDigest: false },
}

function mapPreferences(row: any): UserPreferences {
  const saved = row.notifications && typeof row.notifications === 'object' ? row.notifications : {}
  return { theme: row.theme ?? DEFAULTS.theme, accentTone: row.accent_tone ?? DEFAULTS.accentTone, sidebarCollapsed: Boolean(row.sidebar_collapsed), notifications: { ...DEFAULTS.notifications, ...saved } }
}

export const preferencesService = {
  async load(): Promise<UserPreferences> {
    const { client, userId } = await getAuthenticatedClient()
    const { data, error } = await client.from('user_preferences').upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true }).select().maybeSingle()
    if (error) throw error
    if (data) return mapPreferences(data)
    const result = await client.from('user_preferences').select('*').eq('user_id', userId).single()
    if (result.error) throw result.error
    return mapPreferences(result.data)
  },
  async update(patch: Partial<UserPreferences>): Promise<UserPreferences> {
    const { client, userId } = await getAuthenticatedClient()
    const previous = await client.from('user_preferences').select('*').eq('user_id', userId).maybeSingle()
    if (previous.error) throw previous.error
    const prior = previous.data ? mapPreferences(previous.data) : DEFAULTS
    const next: UserPreferences = { ...prior, ...patch, notifications: { ...prior.notifications, ...(patch.notifications ?? {}) } }
    const { data, error } = await client.from('user_preferences').upsert({ user_id: userId, theme: next.theme, accent_tone: next.accentTone, sidebar_collapsed: next.sidebarCollapsed, notifications: next.notifications, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }).select().single()
    if (error) throw error
    return mapPreferences(data)
  },
}
