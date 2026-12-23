import { handle, ok, requireUser } from '@/lib/api'
import { getDb } from '@/lib/db'

export function GET() {
  return handle(async () => {
    await requireUser(['admin'])
    const users = getDb()
      .prepare(
        `SELECT u.id, u.name, u.email, u.phone, u.role, u.created_at,
                COUNT(b.id) AS bookings,
                COALESCE(SUM(CASE WHEN p.status = 'paid' THEN p.amount END), 0) AS spent
         FROM users u
         LEFT JOIN bookings b ON b.customer_id = u.id
         LEFT JOIN payments p ON p.booking_id = b.id
         GROUP BY u.id ORDER BY u.created_at DESC`,
      )
      .all()
    return ok({ users })
  })
}
