
import type { FocusSession } from '../types/duezy'
import { getAuthenticatedClient } from './serviceUtils'

function mapFocusSession(item: any): FocusSession {
  return {
    id: item.id,
    subjectId: item.subject_id ?? undefined,
    assignmentId: item.assignment_id ?? undefined,
    durationMinutes: item.duration_minutes,
    completedAt: item.completed_at,
    mode: item.mode,
  }
}

export const focusSessionService = {
  async getAll(): Promise<FocusSession[]> {
    const { client, userId } = await getAuthenticatedClient()

    const { data, error } = await client
      .from('focus_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false })

    if (error) throw error

    return (data ?? []).map(mapFocusSession)
  },

  async create(
    input: Omit<FocusSession, 'id' | 'completedAt'> & { idempotencyKey?: string },
  ): Promise<{ session: FocusSession; created: boolean }> {
    const { client, userId } = await getAuthenticatedClient()

    const payload = {
        user_id: userId,
        subject_id: input.subjectId || null,
        assignment_id: input.assignmentId || null,
        duration_minutes: input.durationMinutes,
        completed_at: new Date().toISOString(),
        mode: input.mode,
        ...(input.idempotencyKey ? { idempotency_key: input.idempotencyKey } : {}),
    }
    const { data, error } = input.idempotencyKey
      ? await client.from('focus_sessions').upsert(payload, {
          onConflict: 'user_id,idempotency_key',
          ignoreDuplicates: true,
        }).select().maybeSingle()
      : await client.from('focus_sessions').insert(payload).select().single()

    if (error) throw error
    if (data) return { session: mapFocusSession(data), created: true }
    if (!input.idempotencyKey) throw new Error('Unable to confirm the saved focus session.')
    const existing = await client.from('focus_sessions').select('*')
      .eq('user_id', userId).eq('idempotency_key', input.idempotencyKey!).single()
    if (existing.error) throw existing.error
    return { session: mapFocusSession(existing.data), created: false }
  },
}
