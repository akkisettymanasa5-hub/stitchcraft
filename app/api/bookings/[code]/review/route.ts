import { ApiError, handle, int, ok, readJson, requireUser, str } from '@/lib/api'
import { getDb } from '@/lib/db'
import { getBookingForUser, notify } from '@/lib/queries'

export function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  return handle(async () => {
    const user = await requireUser(['customer'])
    const booking = getBookingForUser((await ctx.params).code, user)
    if (!booking) throw new ApiError(404, 'Booking not found.')
    if (booking.status !== 'delivered') throw new ApiError(400, 'You can review a booking once it has been delivered.')
    const body = await readJson(req)
    const rating = int(body.rating, { min: 1, max: 5, field: 'Rating' })
    const comment = str(body.comment, { max: 500, field: 'Review' })
    try {
      getDb()
        .prepare('INSERT INTO reviews (booking_id, customer_id, tailor_id, rating, comment) VALUES (?, ?, ?, ?, ?)')
        .run(booking.id, user.id, booking.tailor_id, rating, comment)
    } catch (err) {
      if (err instanceof Error && err.message.includes('UNIQUE')) throw new ApiError(409, 'You have already reviewed this booking.')
      throw err
    }
    const tailor = getDb().prepare('SELECT user_id FROM tailors WHERE id = ?').get(booking.tailor_id) as { user_id: number }
    notify(tailor.user_id, 'New review', `${user.name} rated ${booking.service_name} ${rating}/5.`)
    return ok({ success: true }, 201)
  })
}
