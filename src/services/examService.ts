import type { Exam } from '../types/duezy'
import { getAuthenticatedClient } from './serviceUtils'

function mapExam(row: any): Exam {
  return { id: row.id, title: row.title, subjectId: row.subject_id ?? '', date: row.exam_date ?? '', time: typeof row.exam_time === 'string' ? row.exam_time.slice(0, 5) : '', location: row.location ?? '', topics: Array.isArray(row.topics) ? row.topics : [] }
}

export const examService = {
  async getAll(): Promise<Exam[]> {
    const { client, userId } = await getAuthenticatedClient()
    const { data, error } = await client.from('exams').select('*').eq('user_id', userId).order('exam_date', { ascending: true })
    if (error) throw error
    return (data ?? []).map(mapExam)
  },
  async create(exam: Omit<Exam, 'id'>): Promise<Exam> {
    const { client, userId } = await getAuthenticatedClient()
    const { data, error } = await client.from('exams').insert({ user_id: userId, title: exam.title, subject_id: exam.subjectId || null, exam_date: exam.date || null, exam_time: exam.time || null, location: exam.location, topics: exam.topics }).select().single()
    if (error) throw error
    return mapExam(data)
  },
  async update(id: string, patch: Partial<Exam>): Promise<Exam> {
    const { client, userId } = await getAuthenticatedClient()
    const updates: Record<string, unknown> = {}
    if (patch.title !== undefined) updates.title = patch.title
    if (patch.subjectId !== undefined) updates.subject_id = patch.subjectId || null
    if (patch.date !== undefined) updates.exam_date = patch.date || null
    if (patch.time !== undefined) updates.exam_time = patch.time || null
    if (patch.location !== undefined) updates.location = patch.location
    if (patch.topics !== undefined) updates.topics = patch.topics
    if (Object.keys(updates).length === 0) throw new Error('No exam changes were provided.')
    const { data, error } = await client.from('exams').update(updates).eq('id', id).eq('user_id', userId).select().single()
    if (error) throw error
    return mapExam(data)
  },
  async delete(id: string): Promise<void> {
    const { client, userId } = await getAuthenticatedClient()
    const { error } = await client.from('exams').delete().eq('id', id).eq('user_id', userId)
    if (error) throw error
  },
}
