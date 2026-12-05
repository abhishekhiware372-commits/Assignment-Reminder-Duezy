import type { NotificationItem } from '../types/duezy'
import { getAuthenticatedClient } from './serviceUtils'

function mapNotification(row: any): NotificationItem {
  return { id: row.id, type: row.type, title: row.title, message: row.message ?? '', timestamp: row.timestamp, read: Boolean(row.read), relatedRoute: row.related_route ?? undefined }
}

export const notificationService = {
  async getAll(): Promise<NotificationItem[]> {
    const { client, userId } = await getAuthenticatedClient()
    const { data, error } = await client.from('notifications').select('*').eq('user_id', userId).order('timestamp', { ascending: false })
    if (error) throw error
    return (data ?? []).map(mapNotification)
  },
  async create(input: Omit<NotificationItem, 'id' | 'timestamp'>): Promise<NotificationItem> {
    const { client, userId } = await getAuthenticatedClient()
    const { data, error } = await client.from('notifications').insert({ user_id: userId, type: input.type, title: input.title, message: input.message, read: input.read, related_route: input.relatedRoute ?? null }).select().single()
    if (error) throw error
    return mapNotification(data)
  },
  async markRead(id: string): Promise<void> {
    const { client, userId } = await getAuthenticatedClient()
    const { error } = await client.from('notifications').update({ read: true }).eq('id', id).eq('user_id', userId)
    if (error) throw error
  },
  async markAllRead(): Promise<void> {
    const { client, userId } = await getAuthenticatedClient()
    const { error } = await client.from('notifications').update({ read: true }).eq('user_id', userId).eq('read', false)
    if (error) throw error
  },
}
