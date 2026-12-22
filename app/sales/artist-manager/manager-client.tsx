'use client'

import { useActionState, useState } from 'react'
import Link from 'next/link'
import { Check, Copy, LockKeyhole, LogOut, Radio, UserPlus, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  createArtistAction,
  generateArtistInviteAction,
  loginSalesManagerAction,
  logoutSalesManagerAction,
  type ArtistManagerActionState,
} from './actions'

type ManagedArtist = {
  artist_id: string
  slug: string
  stage_name: string
  claimed_at: string | null
  is_test: boolean
}

function slugify(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_')
}

export function ArtistManagerLogin({ configured }: { configured: boolean }) {
  const [state, formAction, pending] = useActionState(loginSalesManagerAction, null)

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground">
      <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10">
            <Radio className="h-7 w-7 text-primary" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-primary">RIENG · STAFF ACCESS</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">Artist manager</h1>
          <p className="mt-2 text-sm text-muted-foreground">Create artist profiles and prepare their private signup links.</p>
        </div>

        <section className="rounded-2xl border border-border bg-card p-6 shadow-2xl shadow-black/20 sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-secondary p-2.5"><LockKeyhole className="h-5 w-5" /></div>
            <div>
              <h2 className="font-semibold">Staff sign in</h2>
              <p className="text-sm text-muted-foreground">This area is separate from artist accounts.</p>
            </div>
          </div>

          {!configured ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-foreground">
              Staff access has not been configured yet. Add <code className="font-semibold">SALES_ARTIST_MANAGER_SECRET</code> to the server environment. It must be at least 32 characters long.
            </div>
          ) : (
            <form action={formAction} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="manager-password" className="text-sm font-medium">Staff password</label>
                <Input
                  id="manager-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="h-11 bg-input"
                  placeholder="Enter your staff password"
                />
              </div>
              {state?.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
              <Button type="submit" disabled={pending} className="h-11 w-full">
                {pending ? 'Signing in…' : 'Open artist manager'}
              </Button>
            </form>
          )}
        </section>
        <p className="mt-6 text-center text-xs text-muted-foreground">Artist credentials are created by the artists themselves through their private signup links.</p>
      </div>
    </main>
  )
}

function PendingArtistInvite({ artist }: { artist: ManagedArtist }) {
  const [state, formAction, pending] = useActionState(
    generateArtistInviteAction.bind(null, artist.artist_id),
    null,
  )
  const [copied, setCopied] = useState(false)

  async function copyLink() {
    if (!state?.signupPath) return
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${state.signupPath}`)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="mt-3 space-y-2">
      <form action={formAction}>
        <Button type="submit" size="sm" variant="outline" disabled={pending} className="w-full gap-2 sm:w-auto">
          <Copy className="h-4 w-4" />
          {pending ? 'Generating link…' : 'Generate private signup link'}
        </Button>
      </form>
      {state?.error && <p role="alert" className="text-xs text-red-400">{state.error}</p>}
      {state?.signupPath && (
        <div className="rounded-lg border border-border bg-card p-3">
          <p className="break-all font-mono text-xs">{state.signupPath}</p>
          <Button type="button" size="sm" variant="outline" onClick={copyLink} className="mt-2 gap-2">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Private link copied' : 'Copy private signup link'}
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">
            Generating another link will invalidate this one.
          </p>
        </div>
      )}
    </div>
  )
}

export function ArtistManagerDashboard({ artists }: { artists: ManagedArtist[] }) {
  const [state, formAction, pending] = useActionState(createArtistAction, null)
  const [stageName, setStageName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [copied, setCopied] = useState('')

  const pendingCount = artists.filter(artist => !artist.claimed_at).length
  const activeCount = artists.length - pendingCount

  async function copySignupLink(path: string, key: string) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`)
      setCopied(key)
    } catch {
      setCopied('')
    }
  }

  return (
    <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-primary">
              <Radio className="h-4 w-4" /> RIENG · STAFF TOOLS
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Artist manager</h1>
            <p className="mt-2 text-sm text-muted-foreground">Register an artist, then send them their one-time signup link.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/sales/artist-manager/tickets" className="inline-flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/15">
              Event tickets
            </Link>
            <form action={logoutSalesManagerAction}>
            <Button type="submit" variant="outline" className="gap-2">
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
            </form>
          </div>
        </header>

        <section className="mb-8 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">Registered artists</p>
            <p className="mt-2 text-3xl font-bold tabular-nums">{artists.length}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">Awaiting signup</p>
            <p className="mt-2 text-3xl font-bold tabular-nums">{pendingCount}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">Accounts claimed</p>
            <p className="mt-2 text-3xl font-bold tabular-nums">{activeCount}</p>
          </div>
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-primary/10 p-2.5 text-primary"><UserPlus className="h-5 w-5" /></div>
              <div>
                <h2 className="text-xl font-semibold">Add an artist</h2>
                <p className="text-sm text-muted-foreground">Create their portal identity.</p>
              </div>
            </div>

            <form action={formAction} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="artist-stage-name" className="text-sm font-medium">Artist / stage name</label>
                <Input
                  id="artist-stage-name"
                  name="stageName"
                  value={stageName}
                  onChange={event => {
                    const next = event.target.value
                    setStageName(next)
                    if (!slugEdited) setSlug(slugify(next))
                  }}
                  maxLength={80}
                  required
                  className="h-11 bg-input"
                  placeholder="e.g. The Artist"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="artist-slug" className="text-sm font-medium">Signup URL slug</label>
                <Input
                  id="artist-slug"
                  name="slug"
                  value={slug}
                  onChange={event => {
                    setSlug(event.target.value.toLowerCase())
                    setSlugEdited(true)
                  }}
                  maxLength={80}
                  required
                  className="h-11 bg-input"
                  placeholder="the_artist"
                />
                <p className="text-xs text-muted-foreground">Used in the private signup link. Use lowercase letters, numbers and underscores.</p>
              </div>

              {state?.error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">{state.error}</p>}

              <Button type="submit" disabled={pending || !stageName.trim() || !slug.trim()} className="h-11 w-full">
                {pending ? 'Creating artist…' : 'Create artist'}
              </Button>
            </form>

            {state?.success && state.signupPath && (
              <div className="mt-6 rounded-xl border border-primary/30 bg-primary/5 p-4" role="status">
                <p className="font-semibold text-primary">{state.success}</p>
                <p className="mt-1 text-sm text-muted-foreground">Send this link to the artist so they can register their phone number and set their password.</p>
                <div className="mt-3 break-all rounded-lg border border-border bg-background p-3 font-mono text-xs">
                  {state.signupPath}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-3 w-full gap-2"
                  onClick={() => copySignupLink(state.signupPath!, state.slug || '')}
                >
                  {copied === state.slug ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied === state.slug ? 'Link copied' : 'Copy artist signup link'}
                </Button>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl bg-secondary p-2.5"><Users className="h-5 w-5" /></div>
              <div>
                <h2 className="text-xl font-semibold">Artist accounts</h2>
                <p className="text-sm text-muted-foreground">Track who has completed signup.</p>
              </div>
            </div>

            {artists.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                No artists have been registered yet.
              </div>
            ) : (
              <div className="space-y-3">
                {artists.map(artist => {
                  const isClaimed = Boolean(artist.claimed_at)
                  return (
                    <div key={artist.artist_id} className="rounded-xl border border-border bg-background p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{artist.stage_name}</p>
                          <p className="mt-1 text-xs text-muted-foreground">/{artist.slug}</p>
                          <p className={`mt-2 text-xs font-medium ${isClaimed ? 'text-primary' : 'text-amber-400'}`}>
                            {isClaimed ? 'Account created' : 'Waiting for artist signup'}
                            {artist.is_test ? ' · Test artist' : ''}
                          </p>
                        </div>
                        {!isClaimed && <PendingArtistInvite artist={artist} />}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
