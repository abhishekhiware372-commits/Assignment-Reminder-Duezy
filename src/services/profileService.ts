import type { User, UserMetadata } from '@supabase/supabase-js'
import type { UserProfile } from '../types/duezy'
import { getAuthenticatedClient } from './serviceUtils'

function initials(name: string) {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('') || 'S'
}

function mapProfile(row: any): UserProfile {
  const name = row.display_name || row.email?.split('@')[0] || 'Student'
  return { id: row.id, displayName: name, email: row.email ?? '', university: row.university ?? '', semester: row.semester ?? '', dailyFocusGoalMinutes: row.daily_focus_goal_minutes ?? 90, avatarInitials: row.avatar_initials || initials(name) }
}

export const profileService = {
  async load(user: User): Promise<UserProfile> {
    const { client, userId } = await getAuthenticatedClient()
    const name = typeof user.user_metadata?.display_name === 'string' ? user.user_metadata.display_name : user.email?.split('@')[0] || 'Student'
    const email = user.email ?? ''
    const current = await client.from('profiles').select('*').eq('id', userId).maybeSingle()
    if (current.error) throw current.error

    if (current.data) {
      // Only synchronize the auth-owned field; preserve all user-edited profile data.
      if (current.data.email !== email) {
        const updated = await client.from('profiles').update({ email, updated_at: new Date().toISOString() }).eq('id', userId).select().single()
        if (updated.error) throw updated.error
        return mapProfile(updated.data)
      }
      return mapProfile(current.data)
    }

    // `ignoreDuplicates` makes simultaneous StrictMode/bootstrap requests safe.
    const inserted = await client.from('profiles').upsert(
      { id: userId, email, display_name: name, avatar_initials: initials(name) },
      { onConflict: 'id', ignoreDuplicates: true },
    ).select().maybeSingle()
    if (inserted.error) throw inserted.error
    if (inserted.data) return mapProfile(inserted.data)
    const raced = await client.from('profiles').select('*').eq('id', userId).single()
    if (raced.error) throw raced.error
    if (raced.data.email !== email) {
      const updated = await client.from('profiles').update({ email, updated_at: new Date().toISOString() }).eq('id', userId).select().single()
      if (updated.error) throw updated.error
      return mapProfile(updated.data)
    }
    return mapProfile(raced.data)
  },
  async update(patch: Partial<UserProfile>): Promise<UserProfile> {
    const { client, user, userId } = await getAuthenticatedClient()
    const displayName = patch.displayName?.trim()
    if (patch.email && patch.email.trim() && patch.email.trim() !== (user.email ?? '')) {
      const { error } = await client.auth.updateUser({ email: patch.email.trim() })
      if (error) throw error
    }
    const userMetadata: UserMetadata = {}
    if (displayName) userMetadata.display_name = displayName
    if (Object.keys(userMetadata).length) {
      const { error } = await client.auth.updateUser({ data: userMetadata })
      if (error) throw error
    }
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (displayName) updates.display_name = displayName
    if (patch.university !== undefined) updates.university = patch.university
    if (patch.semester !== undefined) updates.semester = patch.semester
    if (patch.dailyFocusGoalMinutes !== undefined) updates.daily_focus_goal_minutes = patch.dailyFocusGoalMinutes
    if (patch.avatarInitials !== undefined) updates.avatar_initials = patch.avatarInitials
    // Profile creation is handled by load(); updates must not write an older
    // auth email back over a newly verified email or replace unrelated fields.
    const { data, error } = await client.from('profiles').update(updates).eq('id', userId).select().single()
    if (error) throw error
    return mapProfile(data)
  },
}
