'use server'

import { headers } from 'next/headers'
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

export async function createArtistAction(_state: ArtistManagerActionState, form: FormData): Promise<ArtistManagerActionState> {
  try {
    if (!await hasSalesManagerSession()) throw new Error('Staff sign-in required. Sign in again to continue.')

    const stageName = field(form, 'stageName').trim().replace(/\s+/g, ' ')
    const slug = artistSlug(field(form, 'slug'))

    if (stageName.length < 2 || stageName.length > 80) {
      throw new Error('Artist name must be between 2 and 80 characters.')
    }
    if (!slug) {
      throw new Error('Use a URL slug with lowercase letters, numbers and single underscores only.')
    }

    const { data, error } = await adminDb().rpc('sales_create_artist', {
      p_stage_name: stageName,
      p_slug: slug,
    })

    if (error) {
      if (error.code === '23505') throw new Error('That signup URL is already in use. Choose a different slug.')
      if (error.code === '42883' || error.code === 'PGRST202') {
        throw new Error('Artist creation is not installed yet. Apply the latest Radio artist-manager migration.')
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
      signupPath: `/sales/sign-up/${slug}`,
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'The artist could not be created.' }
  }
}
