import { ApiError, handle, ok, readJson, requireUser } from '@/lib/api'
import { simulateCardPayment } from '@/lib/booking-rules'
import { getDb } from '@/lib/db'
import { formatINR } from '@/lib/domain'
import { getBookingForUser, notify } from '@/lib/queries'

export function POST(req: Request, ctx: { params: Promise<{ code: string }> }) {
  return handle(async () => {
    const user = await requireUser(['customer'])
    const booking = getBookingForUser((await ctx.params).code, user)
    if (!booking) throw new ApiError(404, 'Booking not found.')
    if (booking.status === 'cancelled') throw new ApiError(400, 'Cancelled bookings cannot be paid.')
    if (booking.payment_status !== 'pending') throw new ApiError(400, 'This booking has already been paid.')
    const body = await readJson(req)
    const payment = simulateCardPayment(body.card)
    const res = getDb()
      .prepare(
        "UPDATE payments SET status = 'paid', method = ?, transaction_ref = ?, paid_at = datetime('now') WHERE booking_id = ? AND status = 'pending'",
      )
      .run(`card •••• ${payment.last4}`, payment.ref, booking.id)
    if (res.changes === 0) throw new ApiError(409, 'This booking has already been paid.')
    notify(user.id, 'Payment successful', `${formatINR(booking.total_amount)} received for ${booking.booking_code}. Ref ${payment.ref}.`)
    return ok({ transactionRef: payment.ref })
  })
}
