import { handle, ok, requireUser } from '@/lib/api'
import { getDb } from '@/lib/db'

export function GET() {
  return handle(async () => {
    const user = await requireUser()
    const notifications = getDb()
      .prepare('SELECT id, title, message, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 30')
      .all(user.id)
    return ok({ notifications })
  })
}

export function PATCH() {
  return handle(async () => {
    const user = await requireUser()
    getDb().prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(user.id)
    return ok({ success: true })
  })
}
