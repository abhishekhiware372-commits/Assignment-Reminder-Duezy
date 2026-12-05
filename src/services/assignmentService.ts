
import { supabase } from '../lib/supabase'
import type {
  Assignment,
  Priority,
  AssignmentStatus,
} from '../types/duezy'

function getClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  return supabase
}

async function getAuthenticatedUser() {
  const client = getClient()
  const { data, error } = await client.auth.getUser()

  if (error) throw error
  if (!data.user) {
    throw new Error('Please sign in first.')
  }

  return {
    client,
    userId: data.user.id,
  }
}

function mapAssignment(item: any): Assignment {
  return {
    id: item.id,
    title: item.title,
    description: item.description ?? '',
    subjectId: item.subject_id ?? '',
    deadlineDate: item.deadline_date ?? '',
    deadlineTime: typeof item.deadline_time === 'string' ? item.deadline_time.slice(0, 5) : '',
    priority: item.priority as Priority,
    status: item.status as AssignmentStatus,
    tags: Array.isArray(item.tags) ? item.tags : [],
    subtasks: Array.isArray(item.subtasks) ? item.subtasks : [],
    notes: item.notes ?? '',
    archived: item.archived ?? false,
    createdAt: item.created_at ?? '',
    completedAt: item.completed_at ?? undefined,
  }
}

export const assignmentService = {
  async getAll(): Promise<Assignment[]> {
    const { client, userId } = await getAuthenticatedUser()

    const { data, error } = await client
      .from('assignments')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) throw error

    return (data ?? []).map(mapAssignment)
  },

  async create(
    input: Omit<Assignment, 'id' | 'createdAt'>,
  ): Promise<Assignment> {
    const { client, userId } = await getAuthenticatedUser()

    const { data, error } = await client
      .from('assignments')
      .insert({
        user_id: userId,
        title: input.title,
        description: input.description,
        subject_id: input.subjectId || null,
        deadline_date: input.deadlineDate || null,
        deadline_time: input.deadlineTime || null,
        priority: input.priority,
        status: input.status,
        tags: input.tags,
        subtasks: input.subtasks,
        notes: input.notes,
        archived: input.archived,
        completed_at: input.completedAt ?? null,
      })
      .select()
      .single()

    if (error) throw error

    return mapAssignment(data)
  },

  async update(
    id: string,
    patch: Partial<Assignment>,
  ): Promise<Assignment> {
    const { client, userId } = await getAuthenticatedUser()

    const updates: Record<string, unknown> = {}

    if (patch.title !== undefined) updates.title = patch.title
    if (patch.description !== undefined) updates.description = patch.description
    if (patch.subjectId !== undefined) updates.subject_id = patch.subjectId || null
    if (patch.deadlineDate !== undefined) updates.deadline_date = patch.deadlineDate || null
    if (patch.deadlineTime !== undefined) updates.deadline_time = patch.deadlineTime || null
    if (patch.priority !== undefined) updates.priority = patch.priority
    if (patch.status !== undefined) updates.status = patch.status
    if (patch.tags !== undefined) updates.tags = patch.tags
    if (patch.subtasks !== undefined) updates.subtasks = patch.subtasks
    if (patch.notes !== undefined) updates.notes = patch.notes
    if (patch.archived !== undefined) updates.archived = patch.archived
    if (patch.completedAt !== undefined) {
      updates.completed_at = patch.completedAt ?? null
    }

    if (Object.keys(updates).length === 0) {
      throw new Error('No assignment changes were provided.')
    }

    const { data, error } = await client
      .from('assignments')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) throw error

    return mapAssignment(data)
  },

  async delete(id: string): Promise<void> {
    const { client, userId } = await getAuthenticatedUser()

    const { error } = await client
      .from('assignments')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)

    if (error) throw error
  },
}
