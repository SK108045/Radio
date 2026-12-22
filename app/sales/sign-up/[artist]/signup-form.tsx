'use client'
import { useActionState, useState } from 'react'
import { signupAction } from '../../actions'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export function SignupForm({ slug, stageName, inviteToken = '' }: {
  slug: string
  stageName: string
  inviteToken?: string
}) {
  const [state, signup, pending] = useActionState(signupAction.bind(null, slug), null)
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')

  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">{stageName}</h1>
        <p className="text-muted-foreground">
          Create your artist account using your phone number and a password. You can use those details to sign in.
        </p>
      </div>
      <form action={signup} className="space-y-3">
        {inviteToken && <input type="hidden" name="inviteToken" value={inviteToken} />}
        <label htmlFor="signup-phone">Phone number</label>
        <Input
          id="signup-phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="0712 345 678"
          value={phone}
          onChange={event => setPhone(event.target.value)}
          required
        />
        <label htmlFor="signup-password">Password</label>
        <Input
          id="signup-password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          maxLength={128}
          value={password}
          onChange={event => setPassword(event.target.value)}
          required
        />
        <p className="text-sm text-muted-foreground">Use at least 10 characters.</p>
        <label htmlFor="signup-confirm">Confirm password</label>
        <Input
          id="signup-confirm"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={10}
          maxLength={128}
          value={confirmation}
          onChange={event => setConfirmation(event.target.value)}
          required
        />
        {state?.error && <p role="alert" className="text-red-400">{state.error}</p>}
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? 'Creating account…' : 'Create artist account'}
        </Button>
      </form>
    </div>
  )
}
