import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { getDb } from './db'
import type { Role, SessionUser } from './domain'

const COOKIE_NAME = 'sc_session'
const SESSION_DAYS = 7

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

function cookieOptions(expires: Date) {
  const dev = process.env.NODE_ENV === 'development'
  return {
    httpOnly: true,
    // The v0 preview renders inside a cross-site iframe; SameSite=None is required for the cookie to be sent there.
    sameSite: dev ? ('none' as const) : ('lax' as const),
    secure: dev ? true : process.env.NODE_ENV === 'production',
    path: '/',
    expires,
  }
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString('hex')
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000)
  const db = getDb()
  db.prepare("DELETE FROM sessions WHERE expires_at < datetime('now')").run()
  db.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').run(
    hashToken(token),
    userId,
    expires.toISOString().replace('T', ' ').slice(0, 19),
  )
  const store = await cookies()
  store.set(COOKIE_NAME, token, cookieOptions(expires))
}

export async function destroySession() {
  const store = await cookies()
  const token = store.get(COOKIE_NAME)?.value
  if (token) getDb().prepare('DELETE FROM sessions WHERE id = ?').run(hashToken(token))
  store.set(COOKIE_NAME, '', cookieOptions(new Date(0)))
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies()
  const token = store.get(COOKIE_NAME)?.value
  if (!token) return null
  const row = getDb()
    .prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.role, t.id AS tailor_id
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN tailors t ON t.user_id = u.id
       WHERE s.id = ? AND s.expires_at > datetime('now')`,
    )
    .get(hashToken(token)) as SessionUser | undefined
  return row ?? null
}

export async function requirePageUser(roles: Role[], next: string) {
  const user = await getCurrentUser()
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`)
  if (!roles.includes(user.role)) redirect(homeFor(user.role))
  return user
}

export function homeFor(role: Role) {
  if (role === 'admin') return '/admin'
  if (role === 'tailor') return '/tailor'
  return '/dashboard'
}
