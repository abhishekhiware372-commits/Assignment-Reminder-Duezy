import type { StudyNote } from '../types/duezy'
import { getAuthenticatedClient } from './serviceUtils'

function mapNote(row: any): StudyNote {
  return {
    id: row.id,
    title: row.title,
    content: row.content ?? '',
    subjectId: row.subject_id ?? '',
    assignmentId: row.assignment_id ?? undefined,
    tags: Array.isArray(row.tags) ? row.tags : [],
    pinned: Boolean(row.pinned),
    updatedAt: row.updated_at ?? row.created_at ?? '',
  }
}

export const studyNoteService = {
  async getAll(): Promise<StudyNote[]> {
    const { client, userId } = await getAuthenticatedClient()
    const { data, error } = await client.from('study_notes').select('*').eq('user_id', userId).order('pinned', { ascending: false }).order('updated_at', { ascending: false })
    if (error) throw error
    return (data ?? []).map(mapNote)
  },
  async create(input: Omit<StudyNote, 'id' | 'updatedAt'>): Promise<StudyNote> {
    const { client, userId } = await getAuthenticatedClient()
    const { data, error } = await client.from('study_notes').insert({
      user_id: userId, title: input.title, content: input.content,
      subject_id: input.subjectId || null, assignment_id: input.assignmentId || null,
      tags: input.tags, pinned: input.pinned,
    }).select().single()
    if (error) throw error
    return mapNote(data)
  },
  async update(id: string, patch: Partial<StudyNote>): Promise<StudyNote> {
    const { client, userId } = await getAuthenticatedClient()
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (patch.title !== undefined) updates.title = patch.title
    if (patch.content !== undefined) updates.content = patch.content
    if (patch.subjectId !== undefined) updates.subject_id = patch.subjectId || null
    if (patch.assignmentId !== undefined) updates.assignment_id = patch.assignmentId || null
    if (patch.tags !== undefined) updates.tags = patch.tags
    if (patch.pinned !== undefined) updates.pinned = patch.pinned
    const { data, error } = await client.from('study_notes').update(updates).eq('id', id).eq('user_id', userId).select().single()
    if (error) throw error
    return mapNote(data)
  },
  async delete(id: string): Promise<void> {
    const { client, userId } = await getAuthenticatedClient()
    const { error } = await client.from('study_notes').delete().eq('id', id).eq('user_id', userId)
    if (error) throw error
  },
}
