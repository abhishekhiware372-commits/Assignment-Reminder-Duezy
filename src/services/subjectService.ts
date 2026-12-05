
import { supabase } from '../lib/supabase'
import type { Subject, PastelTone } from '../types/duezy'

// Check that Supabase is configured
function getClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  return supabase
}

// Get the currently signed-in user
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

// Make sure the colour matches our TypeScript type
function getPastelTone(value: string | null | undefined): PastelTone {
  const allowedColors: PastelTone[] = [
    'mauve',
    'sage',
    'apricot',
    'lavender',
    'rose',
  ]

  if (value && allowedColors.includes(value as PastelTone)) {
    return value as PastelTone
  }

  return 'mauve'
}

// Convert database data into our Subject format
function mapSubject(item: any): Subject {
  return {
    id: item.id,
    name: item.name,
    code: item.code ?? '',
    instructor: item.instructor ?? '',
    description: item.description ?? '',
    color: getPastelTone(item.color),
    credits: item.credits ?? 0,
  }
}

export const subjectService = {
  // Get subjects belonging to the signed-in user
  async getAll(): Promise<Subject[]> {
    const { client, userId } = await getAuthenticatedUser()

    const { data, error } = await client
      .from('subjects')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })

    if (error) throw error

    return (data ?? []).map(mapSubject)
  },

  // Create a subject
  async create(input: Omit<Subject, 'id'>): Promise<Subject> {
    const { client, userId } = await getAuthenticatedUser()

    const { data, error } = await client
      .from('subjects')
      .insert({
        user_id: userId,
        name: input.name,
        code: input.code,
        instructor: input.instructor,
        description: input.description,
        color: input.color,
        credits: input.credits,
      })
      .select()
      .single()

    if (error) throw error

    return mapSubject(data)
  },

  // Update a subject
  async update(
    id: string,
    patch: Partial<Subject>,
  ): Promise<Subject> {
    const { client, userId } = await getAuthenticatedUser()

    const updates: Record<string, unknown> = {}

    if (patch.name !== undefined) updates.name = patch.name
    if (patch.code !== undefined) updates.code = patch.code
    if (patch.instructor !== undefined) updates.instructor = patch.instructor
    if (patch.description !== undefined) updates.description = patch.description
    if (patch.color !== undefined) updates.color = patch.color
    if (patch.credits !== undefined) updates.credits = patch.credits

    if (Object.keys(updates).length === 0) {
      throw new Error('No subject changes were provided.')
    }

    const { data, error } = await client
      .from('subjects')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) throw error

    return mapSubject(data)
  },

  // Delete a subject
  async delete(id: string): Promise<void> {
    const { client, userId } = await getAuthenticatedUser()

    const { error } = await client
      .from('subjects')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)

    if (error) throw error
  },
}
