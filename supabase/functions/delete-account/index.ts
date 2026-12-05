import { createClient } from 'npm:@supabase/supabase-js@2.109.0'
import { corsHeaders as supabaseCorsHeaders } from 'npm:@supabase/supabase-js@2.109.0/cors'

const corsHeaders = {
  ...supabaseCorsHeaders,
  'Content-Type': 'application/json',
}

const MAX_AUTH_AGE_SECONDS = 5 * 60
const MAX_FUTURE_AUTH_SKEW_SECONDS = 30
const STORAGE_PAGE_SIZE = 1000

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders })
}

function getRecentAuthenticationTime(accessToken: string): number | null {
  try {
    const encodedPayload = accessToken.split('.')[1]
    if (!encodedPayload) return null
    const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')))
    if (!Array.isArray(payload.amr)) return null
    const timestamps = payload.amr
      .map((method: unknown) => {
        if (!method || typeof method !== 'object' || !('timestamp' in method)) return null
        const timestamp = method.timestamp
        return typeof timestamp === 'number' && Number.isFinite(timestamp) && Number.isInteger(timestamp)
          ? timestamp
          : null
      })
      .filter((timestamp: number | null): timestamp is number => timestamp !== null)
    return timestamps.length ? Math.max(...timestamps) : null
  } catch {
    return null
  }
}

async function listUserFiles(
  adminClient: ReturnType<typeof createClient>,
  bucketId: string,
  userId: string,
): Promise<string[]> {
  const bucket = adminClient.storage.from(bucketId)

  async function listFolder(folderPath: string, depth: number): Promise<string[]> {
    if (depth > 32) throw new Error('Storage folder nesting limit exceeded.')
    const paths: string[] = []

    for (let offset = 0; ; offset += STORAGE_PAGE_SIZE) {
      const { data, error } = await bucket.list(folderPath, {
        limit: STORAGE_PAGE_SIZE,
        offset,
      })
      if (error) throw error
      const entries = data ?? []

      for (const entry of entries) {
        if (entry.name === '.emptyFolderPlaceholder') continue
        if (!entry.name || entry.name === '.' || entry.name === '..' || entry.name.includes('/')) {
          throw new Error('Invalid storage entry.')
        }
        const objectPath = `${folderPath}/${entry.name}`
        if (entry.id === null) paths.push(...await listFolder(objectPath, depth + 1))
        else paths.push(objectPath)
      }

      if (entries.length < STORAGE_PAGE_SIZE) break
    }

    return paths
  }

  return listFolder(userId, 0)
}

async function handleDeleteRequest(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (request.method !== 'POST') {
    return jsonResponse(405, { error: 'Use POST to request account deletion.' })
  }

  let confirmation: unknown
  try {
    const body = await request.json()
    confirmation = body && typeof body === 'object' ? (body as { confirmation?: unknown }).confirmation : undefined
  } catch {
    return jsonResponse(400, { error: 'Type DELETE to confirm account deletion.' })
  }
  if (confirmation !== 'DELETE') {
    return jsonResponse(400, { error: 'Type DELETE to confirm account deletion.' })
  }

  const authorization = request.headers.get('Authorization')
  const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
  if (!accessToken) return jsonResponse(401, { error: 'Sign in again before deleting your account.' })

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const publishableKeyMap = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')
  const secretKeyMap = Deno.env.get('SUPABASE_SECRET_KEYS')
  const anonKey = getDefaultKey(publishableKeyMap) ?? Deno.env.get('SUPABASE_ANON_KEY')
  const adminKey = getDefaultKey(secretKeyMap) ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !anonKey || !adminKey) {
    console.error('[delete-account] Required server configuration is missing.')
    return jsonResponse(500, { error: 'Account deletion is not available right now.' })
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  let authData: Awaited<ReturnType<typeof authClient.auth.getUser>>['data']
  let authError: Error | null = null
  try {
    const result = await authClient.auth.getUser(accessToken)
    authData = result.data
    authError = result.error
  } catch {
    return jsonResponse(503, { error: 'Supabase Auth could not be reached. Please retry when your connection is available.' })
  }
  if (authError || !authData.user) {
    return jsonResponse(401, { error: 'Your sign-in session is invalid. Sign in again and retry.' })
  }

  // getUser(accessToken) above verifies the token with Supabase Auth before
  // its AMR timestamp is used for this freshness check.
  const authTime = getRecentAuthenticationTime(accessToken)
  const now = Math.floor(Date.now() / 1000)
  if (
    authTime === null ||
    authTime > now + MAX_FUTURE_AUTH_SKEW_SECONDS ||
    now - authTime > MAX_AUTH_AGE_SECONDS
  ) {
    return jsonResponse(401, { error: 'For your security, confirm your password again before deleting your account.' })
  }

  const adminClient = createClient(supabaseUrl, adminKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // Only inspect the authenticated user's UUID folder in each bucket. If the
  // inventory cannot be checked, abort before deleting the Auth account.
  const filesByBucket = new Map<string, string[]>()
  try {
    const { data: buckets, error: bucketError } = await adminClient.storage.listBuckets()
    if (bucketError) throw bucketError
    for (const bucket of buckets ?? []) {
      const files = await listUserFiles(adminClient, bucket.id, authData.user.id)
      if (files.length) filesByBucket.set(bucket.id, files)
    }
  } catch {
    return jsonResponse(503, {
      error: 'Account-owned storage could not be checked safely. No account data was deleted. Please retry later.',
    })
  }

  // Only remove objects enumerated beneath this verified user's UUID folder.
  // If any removal fails, stop before deleting the Auth user.
  for (const [bucketId, paths] of filesByBucket) {
    for (let offset = 0; offset < paths.length; offset += 100) {
      try {
        const { error } = await adminClient.storage.from(bucketId).remove(paths.slice(offset, offset + 100))
        if (error) {
          console.error(`[delete-account] Storage cleanup failed in bucket ${bucketId}.`)
          return jsonResponse(503, {
            error: 'Some account files could not be removed. Your account was not deleted; please retry or contact support.',
            deleted: false,
            storageCleanupComplete: false,
          })
        }
      } catch {
        console.error(`[delete-account] Storage cleanup could not reach bucket ${bucketId}.`)
        return jsonResponse(503, {
          error: 'Some account files could not be removed. Your account was not deleted; please retry or contact support.',
          deleted: false,
          storageCleanupComplete: false,
        })
      }
    }
  }

  // The caller cannot submit a user ID; the verified token is the only source.
  try {
    const { error } = await adminClient.auth.admin.deleteUser(authData.user.id)
    if (error) {
      console.error('[delete-account] Auth Admin API could not delete the verified user.')
      return jsonResponse(500, {
        error: 'Your account files were removed, but the account could not be deleted. Your account remains active; please contact support.',
        deleted: false,
        storageCleanupComplete: true,
        authDeletionConfirmed: false,
      })
    }
  } catch {
    console.error('[delete-account] Auth deletion request failed after account files were removed.')
    return jsonResponse(503, {
      error: 'Your account files were removed, but the account deletion could not be confirmed. Please contact support before retrying.',
      deleted: false,
      storageCleanupComplete: true,
      authDeletionConfirmed: false,
    })
  }

  return jsonResponse(200, { deleted: true, storageCleanupComplete: true, authDeletionConfirmed: true })
}

function getDefaultKey(jsonValue: string | undefined): string | null {
  if (!jsonValue) return null
  try {
    const parsed = JSON.parse(jsonValue) as Record<string, unknown>
    return typeof parsed.default === 'string' && parsed.default.length > 0 ? parsed.default : null
  } catch {
    return null
  }
}

Deno.serve((request: Request) => handleDeleteRequest(request).catch(() => {
  console.error('[delete-account] An unexpected error interrupted the request.')
  return jsonResponse(500, { error: 'Account deletion could not be completed. Please try again.' })
}))
