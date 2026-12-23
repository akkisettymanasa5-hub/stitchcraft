import { ApiError, handle, ok } from '@/lib/api'
import { getDb } from '@/lib/db'

export function GET(req: Request) {
  return handle(async () => {
    const code = (new URL(req.url).searchParams.get('code') ?? '').trim().toUpperCase()
    if (!/^SC-[A-Z0-9]{6}$/.test(code)) throw new ApiError(400, 'Booking IDs look like SC-XXXXXX.')
    const db = getDb()
    const booking = db
      .prepare(
        `SELECT b.id, b.booking_code, b.status, b.appointment_date, b.estimated_delivery, s.name AS service_name
         FROM bookings b JOIN services s ON s.id = b.service_id WHERE b.booking_code = ?`,
      )
      .get(code) as { id: number; booking_code: string; status: string; appointment_date: string; estimated_delivery: string; service_name: string } | undefined
    if (!booking) throw new ApiError(404, 'No booking found with that ID.')
    const history = db
      .prepare('SELECT status, created_at FROM booking_status_history WHERE booking_id = ? ORDER BY created_at, id')
      .all(booking.id)
    const { id: _id, ...publicBooking } = booking
    return ok({ booking: publicBooking, history })
  })
}
