'use server'

import { headers } from 'next/headers'
import { randomBytes } from 'node:crypto'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { adminDb, rateLimit } from '@/lib/supabase-admin'
import { artistSlug, digest } from '@/lib/sales-security'
import {
  clearSalesManagerSession,
  hasSalesManagerSession,
  isSalesManagerConfigured,
  setSalesManagerSession,
  verifySalesManagerPassword,
} from '@/lib/sales-manager-auth'

export type ArtistManagerActionState = {
  error?: string
  success?: string
  stageName?: string
  slug?: string
  signupPath?: string
} | null

const field = (form: FormData, name: string) => String(form.get(name) || '')

export async function loginSalesManagerAction(_state: ArtistManagerActionState, form: FormData) {
  if (!isSalesManagerConfigured()) {
    return { error: 'Staff access is not configured. Add SALES_ARTIST_MANAGER_SECRET (at least 32 characters) to the server environment.' }
  }

  try {
    const forwardedFor = (await headers()).get('x-forwarded-for') || 'unknown'
    const ip = forwardedFor.split(',')[0].trim() || 'unknown'
    await rateLimit(`artist-manager-login:${digest(ip)}`, 5, 900)

    if (!verifySalesManagerPassword(field(form, 'password'))) {
      return { error: 'Incorrect staff password.' }
    }

    await setSalesManagerSession()
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Staff sign-in could not be completed.' }
  }

  redirect('/sales/artist-manager')
}

export async function logoutSalesManagerAction() {
  await clearSalesManagerSession()
  redirect('/sales/artist-manager')
}


export async function generateArtistInviteAction(
  artistId: string,
  _state: ArtistManagerActionState,
  _form: FormData,
): Promise<ArtistManagerActionState> {
  try {
    if (!await hasSalesManagerSession()) throw new Error('Staff sign-in required. Sign in again to continue.')
    if (!/^[0-9a-f-]{36}$/i.test(artistId)) throw new Error('Invalid artist record.')
    await rateLimit(`artist-manager-invite:${artistId}`, 10, 900)

    const inviteToken = randomBytes(32).toString('base64url')
    const { data, error } = await adminDb()
      .from('sales_artist_registry')
      .update({ invite_token_hash: digest(inviteToken) })
      .eq('artist_id', artistId)
      .is('claimed_at', null)
      .select('slug,stage_name')
      .maybeSingle()

    if (error) throw new Error('A new signup link could not be generated.')
    if (!data) throw new Error('This artist has already signed up or no longer exists.')

    return {
      success: 'A new private signup link is ready. Any earlier link has been invalidated.',
      stageName: data.stage_name,
      slug: data.slug,
      signupPath: `/sales/sign-up/${data.slug}?invite=${inviteToken}`,
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'A signup link could not be generated.' }
  }
}

export async function createArtistAction(_state: ArtistManagerActionState, form: FormData): Promise<ArtistManagerActionState> {
  try {
    if (!await hasSalesManagerSession()) throw new Error('Staff sign-in required. Sign in again to continue.')

    const stageName = field(form, 'stageName').trim().replace(/\s+/g, ' ')
    const slug = artistSlug(field(form, 'slug'))
    const inviteToken = randomBytes(32).toString('base64url')

    if (stageName.length < 2 || stageName.length > 80) {
      throw new Error('Artist name must be between 2 and 80 characters.')
    }
    if (!slug) {
      throw new Error('Use a URL slug with lowercase letters, numbers and single underscores only.')
    }

    const { data, error } = await adminDb().rpc('sales_create_artist_with_invite', {
      p_stage_name: stageName,
      p_slug: slug,
      p_invite_token_hash: digest(inviteToken),
    })

    if (error) {
      if (error.code === '23505') throw new Error('That signup URL is already in use. Choose a different slug.')
      if (error.code === '42883' || error.code === 'PGRST202') {
        throw new Error('Artist creation is not installed yet. Apply the latest Radio artist-invite migration.')
      }
      throw new Error('The artist could not be created. Check the database connection and try again.')
    }

    const created = Array.isArray(data) ? data[0] : data
    if (!created?.artist_id || !created?.slug) throw new Error('The database did not return the created artist.')

    revalidatePath('/sales/artist-manager')
    return {
      success: `${stageName} has been added to the artist portal.`,
      stageName,
      slug,
      signupPath: `/sales/sign-up/${slug}?invite=${inviteToken}`,
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'The artist could not be created.' }
  }
}
