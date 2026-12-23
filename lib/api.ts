import { NextResponse } from 'next/server'
import { getCurrentUser } from './auth'
import type { Role, SessionUser } from './domain'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status })
}

export async function requireUser(roles?: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) throw new ApiError(401, 'Please sign in to continue.')
  if (roles && !roles.includes(user.role)) throw new ApiError(403, 'You do not have permission for this action.')
  return user
}

export function handle(fn: () => Promise<Response>) {
  return fn().catch((err: unknown) => {
    if (err instanceof ApiError) return NextResponse.json({ error: err.message }, { status: err.status })
    console.error('[stitchcraft] API error', err)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  })
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error()
    return body as Record<string, unknown>
  } catch {
    throw new ApiError(400, 'Invalid request body.')
  }
}

export function str(value: unknown, { max = 500, required = false, field = 'Field' } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) throw new ApiError(400, `${field} is required.`)
    return ''
  }
  if (typeof value !== 'string') throw new ApiError(400, `${field} must be text.`)
  const trimmed = value.trim()
  if (required && !trimmed) throw new ApiError(400, `${field} is required.`)
  if (trimmed.length > max) throw new ApiError(400, `${field} is too long.`)
  return trimmed
}

export function int(value: unknown, { min = 0, max = Number.MAX_SAFE_INTEGER, field = 'Value' } = {}) {
  const n = typeof value === 'string' ? Number(value) : value
  if (typeof n !== 'number' || !Number.isInteger(n) || n < min || n > max) {
    throw new ApiError(400, `${field} is invalid.`)
  }
  return n
}

export function measurementValue(value: unknown, field: string) {
  if (value === undefined || value === null || value === '') return null
  const n = typeof value === 'string' ? Number(value) : value
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0 || n > 120) {
    throw new ApiError(400, `${field} must be between 0 and 120 inches.`)
  }
  return Math.round(n * 10) / 10
}
