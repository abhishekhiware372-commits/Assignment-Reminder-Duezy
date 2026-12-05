import type { ActivityEvent, PastelTone } from '../types/duezy'
import { getAuthenticatedClient } from './serviceUtils'

function mapActivity(row: any): ActivityEvent {
  return { id: row.id, label: row.label, detail: row.detail ?? '', timestamp: row.timestamp, tone: row.tone }
}

export const activityService = {
  async getAll(): Promise<ActivityEvent[]> {
    const { client, userId } = await getAuthenticatedClient()
    const { data, error } = await client.from('activity_events').select('*').eq('user_id', userId).order('timestamp', { ascending: false }).limit(50)
    if (error) throw error
    return (data ?? []).map(mapActivity)
  },
  async create(label: string, detail: string, tone: PastelTone): Promise<ActivityEvent> {
    const { client, userId } = await getAuthenticatedClient()
    const { data, error } = await client.from('activity_events').insert({ user_id: userId, label, detail, tone }).select().single()
    if (error) throw error
    return mapActivity(data)
  },
}
