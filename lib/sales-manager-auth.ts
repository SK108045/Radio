import 'server-only'
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

const COOKIE_NAME = 'rieng_artist_manager'
const SESSION_TTL_SECONDS = 8 * 60 * 60
const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000

function managerSecret() {
  const secret = process.env.SALES_ARTIST_MANAGER_SECRET || ''
  return secret.length >= 32 ? secret : null
}

export function isSalesManagerConfigured() {
  return managerSecret() !== null
}

export function verifySalesManagerPassword(password: string) {
  const secret = managerSecret()
  if (!secret || typeof password !== 'string') return false

  const supplied = createHash('sha256').update(password).digest()
  const expected = createHash('sha256').update(secret).digest()
  return password.length === secret.length && timingSafeEqual(supplied, expected)
}

function sessionSignature(payload: string, secret: string) {
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

function validSession(token: string) {
  const secret = managerSecret()
  if (!secret || typeof token !== 'string') return false

  const [expiresAtText, nonce, signature, extra] = token.split('.')
  if (extra !== undefined || !/^\d{13}$/.test(expiresAtText || '') || !/^[a-f0-9]{48}$/.test(nonce || '') || !/^[A-Za-z0-9_-]{43}$/.test(signature || '')) return false

  const expiresAt = Number(expiresAtText)
  const now = Date.now()
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now || expiresAt > now + SESSION_TTL_MS + 60_000) return false

  const payload = `${expiresAtText}.${nonce}`
  const expected = Buffer.from(sessionSignature(payload, secret))
  const supplied = Buffer.from(signature)
  return expected.length === supplied.length && timingSafeEqual(expected, supplied)
}

export async function hasSalesManagerSession() {
  const token = (await cookies()).get(COOKIE_NAME)?.value || ''
  return validSession(token)
}

export async function setSalesManagerSession() {
  const secret = managerSecret()
  if (!secret) throw new Error('Staff access is not configured.')

  const expiresAt = Date.now() + SESSION_TTL_MS
  const nonce = randomBytes(24).toString('hex')
  const payload = `${expiresAt}.${nonce}`
  const token = `${payload}.${sessionSignature(payload, secret)}`

  ;(await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/sales/artist-manager',
    maxAge: SESSION_TTL_SECONDS,
  })
}

export async function clearSalesManagerSession() {
  ;(await cookies()).delete({ name: COOKIE_NAME, path: '/sales/artist-manager' })
}
