import 'server-only'
import WebSocket from 'ws'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { hasRadioBackend, radioBackendSupabaseConfig } from '@/lib/radio-backend'

let client: SupabaseClient | undefined

export function adminDb() {
  if (client) return client
  const auth = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  if (hasRadioBackend()) {
    const backend = radioBackendSupabaseConfig()
    client = createClient(backend.url, backend.key, {
      auth,
      realtime: { transport: WebSocket as any },
      global: { fetch: backend.fetch },
    })
    return client
  }

  // Compatibility fallback for existing deployments. Production can remove
  // these direct secrets after Cloudflare Worker secrets are configured.
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!key || !url) throw new Error('Radio Supabase is not configured. Set the Cloudflare backend token or the server-side Supabase service key.')
  client = createClient(url, key, {
    auth,
    realtime: { transport: WebSocket as any },
  })
  return client
}

export function requireData<T>(result: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (result.error || result.data === null) throw new Error('The database operation could not be completed.')
  return result.data as NonNullable<T>
}

export async function rateLimit(key: string, max: number, seconds: number) {
  const allowed = requireData(await adminDb().rpc('sales_rate_limit', { p_key: key, p_max: max, p_seconds: seconds }))
  if (!allowed) throw new Error('Too many attempts. Please wait and try again.')
}
