import { ApiError, handle, ok, readJson, str } from '@/lib/api'
import { createSession } from '@/lib/auth'
import { getDb } from '@/lib/db'
import { verifyPassword } from '@/lib/password'

const attempts = new Map<string, { count: number; resetAt: number }>()
const MAX_ATTEMPTS = 8
const WINDOW_MS = 10 * 60_000

export function POST(req: Request) {
  return handle(async () => {
    const body = await readJson(req)
    const email = str(body.email, { required: true, max: 120, field: 'Email' }).toLowerCase()
    const password = typeof body.password === 'string' ? body.password.slice(0, 128) : ''

    const entry = attempts.get(email)
    if (entry && entry.resetAt > Date.now() && entry.count >= MAX_ATTEMPTS) {
      throw new ApiError(429, 'Too many sign-in attempts. Please wait a few minutes and try again.')
    }

    const user = getDb().prepare('SELECT id, role, password_hash FROM users WHERE email = ?').get(email) as
      | { id: number; role: string; password_hash: string }
      | undefined
    if (!user || !verifyPassword(password, user.password_hash)) {
      const current = entry && entry.resetAt > Date.now() ? entry : { count: 0, resetAt: Date.now() + WINDOW_MS }
      attempts.set(email, { ...current, count: current.count + 1 })
      throw new ApiError(401, 'Invalid email or password.')
    }
    attempts.delete(email)
    await createSession(user.id)
    return ok({ role: user.role })
  })
}
