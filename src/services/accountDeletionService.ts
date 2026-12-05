import { supabase } from '../lib/supabase'

interface DeleteAccountResult {
  storageCleanupComplete: boolean
  localStateCleared: boolean
}

function getFunctionErrorMessage(error: unknown): Promise<string> {
  const context = (error as { context?: unknown } | null)?.context
  if (context instanceof Response) {
    return context.clone().json().then((body: unknown) => {
      if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string') {
        return body.error
      }
      return 'Account deletion could not be completed. Please try again.'
    }).catch(() => 'Account deletion could not be completed. Please try again.')
  }
  return Promise.resolve(error instanceof Error ? error.message : 'Account deletion could not be completed. Please try again.')
}

export const accountDeletionService = {
  async deleteCurrentAccount(password: string, confirmation: string): Promise<DeleteAccountResult> {
    if (!supabase) throw new Error('Supabase is not configured.')

    const { data: currentData, error: currentError } = await supabase.auth.getUser()
    if (currentError) throw new Error('Your sign-in session could not be verified. Sign in again and retry.')
    const user = currentData.user
    if (!user?.email) throw new Error('A verified email/password account is required to confirm deletion.')

    const { data: reauthData, error: reauthError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password,
    })
    if (reauthError || !reauthData.session?.access_token) {
      throw new Error('Password verification failed. Check your current password and try again.')
    }

    const { data, error: functionError } = await supabase.functions.invoke('delete-account', {
      body: { confirmation },
      headers: { Authorization: `Bearer ${reauthData.session.access_token}` },
    })
    if (functionError) throw new Error(await getFunctionErrorMessage(functionError))

    const result = data as { deleted?: boolean; storageCleanupComplete?: boolean } | null
    if (!result?.deleted) {
      throw new Error('The server did not confirm account deletion. Your account was not signed out.')
    }

    let localStateCleared = true
    for (const key of [
      `duezy-focus-timer-v2-${user.id}`,
      `duezy-focus-preferences-v2-${user.id}`,
      `duezy-break-preferences-v2-${user.id}`,
    ]) {
      try {
        localStorage.removeItem(key)
      } catch {
        localStateCleared = false
      }
    }

    const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
    if (signOutError) localStateCleared = false

    return {
      storageCleanupComplete: result.storageCleanupComplete !== false,
      localStateCleared,
    }
  },
}
