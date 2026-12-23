import { ApiError, handle, ok, readJson, str } from '@/lib/api'
import { createSession } from '@/lib/auth'
import { getDb } from '@/lib/db'
import { hashPassword } from '@/lib/password'
import { notify } from '@/lib/queries'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function POST(req: Request) {
  return handle(async () => {
    const body = await readJson(req)
    const name = str(body.name, { required: true, max: 80, field: 'Name' })
    const email = str(body.email, { required: true, max: 120, field: 'Email' }).toLowerCase()
    const phone = str(body.phone, { max: 20, field: 'Phone' })
    const password = typeof body.password === 'string' ? body.password : ''
    if (!EMAIL_RE.test(email)) throw new ApiError(400, 'Please enter a valid email address.')
    if (phone && !/^[+\d\s-]{7,20}$/.test(phone)) throw new ApiError(400, 'Please enter a valid phone number.')
    if (password.length < 8 || password.length > 128 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      throw new ApiError(400, 'Password must be at least 8 characters and include a letter and a number.')
    }
    const db = getDb()
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
      throw new ApiError(409, 'Unable to create an account with these details. Try signing in instead.')
    }
    const res = db
      .prepare("INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'customer')")
      .run(name, email, phone || null, hashPassword(password))
    const userId = Number(res.lastInsertRowid)
    notify(userId, 'Welcome to STITCHCRAFT', 'Save your measurements once and reuse them for every booking.')
    await createSession(userId)
    return ok({ role: 'customer' }, 201)
  })
}
