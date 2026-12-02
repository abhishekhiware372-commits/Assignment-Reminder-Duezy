
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''

const supabasePublishableKey =
  (
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
    import.meta.env.VITE_SUPABASE_ANON_KEY
  )?.trim() ?? ''

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabasePublishableKey
)

if (!isSupabaseConfigured && import.meta.env.DEV) {
  console.warn(
    '[Duezy][Supabase] Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. ' +
      'Add your Supabase credentials to .env.local.',
  )
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

export interface SupabaseConnectionResult {
  ok: boolean
  message: string
}

/**
 * Checks whether the frontend can communicate with Supabase Auth.
 * Does not require database tables or user login.
 */
export async function verifySupabaseConnection(): Promise<SupabaseConnectionResult> {
  if (!supabase || !isSupabaseConfigured) {
    return {
      ok: false,
      message:
        'Supabase environment variables are not configured.',
    }
  }

  try {
    const { error } = await supabase.auth.getSession()

    if (error) {
      return {
        ok: false,
        message: `Supabase Auth check failed: ${error.message}`,
      }
    }

    return {
      ok: true,
      message: 'Supabase Auth API connected successfully.',
    }
  } catch (err) {
    const reason =
      err instanceof Error ? err.message : 'Unknown network error'

    return {
      ok: false,
      message: `Unable to reach Supabase: ${reason}`,
    }
  }
}
