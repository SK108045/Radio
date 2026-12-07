import { adminDb } from '@/lib/supabase-admin'
import { hasSalesManagerSession, isSalesManagerConfigured } from '@/lib/sales-manager-auth'
import { ArtistManagerDashboard, ArtistManagerLogin } from './manager-client'

export const dynamic = 'force-dynamic'

export default async function ArtistManagerPage() {
  const configured = isSalesManagerConfigured()
  const authenticated = configured && await hasSalesManagerSession()

  if (!authenticated) {
    return <ArtistManagerLogin configured={configured} />
  }

  const { data, error } = await adminDb()
    .from('sales_artist_registry')
    .select('artist_id,slug,stage_name,claimed_at,is_test')
    .order('stage_name', { ascending: true })

  if (error) throw new Error('Artist records could not be loaded. Check the Supabase connection.')

  return <ArtistManagerDashboard artists={data || []} />
}
