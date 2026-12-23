import { ApiError, handle, int, ok, readJson, requireUser } from '@/lib/api'
import { assertBookableSlot, isSlotConflict } from '@/lib/booking-rules'
import { getDb, transaction } from '@/lib/db'
import { BOOKING_STATUSES, type BookingStatus, formatDate, formatSlot, NEXT_STATUS, STATUS_LABEL, toISODate } from '@/lib/domain'
import { getBookingForUser, getBookingHistory, notify } from '@/lib/queries'

type Ctx = { params: Promise<{ code: string }> }

export function GET(_req: Request, ctx: Ctx) {
  return handle(async () => {
    const user = await requireUser()
    const booking = getBookingForUser((await ctx.params).code, user)
    if (!booking) throw new ApiError(404, 'Booking not found.')
    const measurement = booking.measurement_id
      ? getDb().prepare('SELECT * FROM measurements WHERE id = ?').get(booking.measurement_id)
      : null
    return ok({ booking, history: getBookingHistory(booking.id), measurement: measurement ?? null })
  })
}

export function PATCH(req: Request, ctx: Ctx) {
  return handle(async () => {
    const user = await requireUser()
    const booking = getBookingForUser((await ctx.params).code, user)
    if (!booking) throw new ApiError(404, 'Booking not found.')
    const body = await readJson(req)
    const db = getDb()
    const tailorUser = db.prepare('SELECT user_id FROM tailors WHERE id = ?').get(booking.tailor_id) as { user_id: number }

    switch (body.action) {
      case 'cancel': {
        if (user.role === 'tailor') throw new ApiError(403, 'Tailors cannot cancel bookings. Contact the studio admin.')
        if (!['pending', 'confirmed'].includes(booking.status)) throw new ApiError(400, 'Only pending or confirmed bookings can be cancelled.')
        if (user.role === 'customer' && booking.appointment_date < toISODate(new Date())) {
          throw new ApiError(400, 'Past appointments cannot be cancelled.')
        }
        transaction((tx) => {
          tx.prepare("UPDATE bookings SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?").run(booking.id)
          tx.prepare("UPDATE payments SET status = 'refunded' WHERE booking_id = ? AND status = 'paid'").run(booking.id)
          tx.prepare("INSERT INTO booking_status_history (booking_id, status, changed_by, note) VALUES (?, 'cancelled', ?, ?)").run(
            booking.id,
            user.id,
            user.role === 'admin' ? 'Cancelled by studio' : 'Cancelled by customer',
          )
        })
        const refundNote = booking.payment_status === 'paid' ? ' Your payment has been refunded.' : ''
        notify(booking.customer_id, 'Booking cancelled', `${booking.service_name} (${booking.booking_code}) has been cancelled.${refundNote}`)
        notify(tailorUser.user_id, 'Appointment cancelled', `${booking.booking_code} on ${formatDate(booking.appointment_date)} was cancelled.`)
        break
      }

      case 'status': {
        if (user.role === 'customer') throw new ApiError(403, 'You cannot change the booking status.')
        const status = body.status as BookingStatus
        if (!BOOKING_STATUSES.includes(status) || status === 'cancelled') throw new ApiError(400, 'Invalid status.')
        if (booking.status === 'cancelled') throw new ApiError(400, 'Cancelled bookings cannot be updated.')
        if (user.role === 'tailor' && NEXT_STATUS[booking.status] !== status) {
          throw new ApiError(400, 'Status can only move to the next stage.')
        }
        if (status === booking.status) break
        transaction((tx) => {
          tx.prepare("UPDATE bookings SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, booking.id)
          tx.prepare('INSERT INTO booking_status_history (booking_id, status, changed_by) VALUES (?, ?, ?)').run(booking.id, status, user.id)
          if (status === 'delivered') {
            tx.prepare("UPDATE payments SET status = 'paid', paid_at = COALESCE(paid_at, datetime('now')) WHERE booking_id = ? AND status = 'pending'").run(booking.id)
          }
        })
        notify(booking.customer_id, `Order ${STATUS_LABEL[status]}`, `${booking.service_name} (${booking.booking_code}) is now ${STATUS_LABEL[status].toLowerCase()}.`)
        break
      }

      case 'reschedule': {
        if (user.role === 'tailor') throw new ApiError(403, 'Tailors cannot reschedule bookings.')
        if (!['pending', 'confirmed'].includes(booking.status)) throw new ApiError(400, 'Only upcoming bookings can be rescheduled.')
        const { date, slot } = assertBookableSlot(body.date, body.slot)
        try {
          transaction((tx) => {
            tx.prepare("UPDATE bookings SET appointment_date = ?, time_slot = ?, updated_at = datetime('now') WHERE id = ?").run(date, slot, booking.id)
            tx.prepare('INSERT INTO booking_status_history (booking_id, status, changed_by, note) VALUES (?, ?, ?, ?)').run(
              booking.id,
              booking.status,
              user.id,
              `Rescheduled to ${formatDate(date)} ${formatSlot(slot)}`,
            )
          })
        } catch (err) {
          if (isSlotConflict(err)) throw new ApiError(409, 'That slot is already booked for this tailor.')
          throw err
        }
        notify(tailorUser.user_id, 'Appointment rescheduled', `${booking.booking_code} moved to ${formatDate(date)} at ${formatSlot(slot)}.`)
        notify(booking.customer_id, 'Appointment rescheduled', `${booking.booking_code} is now on ${formatDate(date)} at ${formatSlot(slot)}.`)
        break
      }

      case 'assign': {
        if (user.role !== 'admin') throw new ApiError(403, 'Only admins can reassign tailors.')
        const tailorId = int(body.tailorId, { min: 1, field: 'Tailor' })
        if (tailorId === booking.tailor_id) break
        if (['delivered', 'cancelled'].includes(booking.status)) throw new ApiError(400, 'Closed bookings cannot be reassigned.')
        const target = db
          .prepare('SELECT t.user_id FROM tailors t JOIN tailor_services ts ON ts.tailor_id = t.id AND ts.service_id = ? WHERE t.id = ?')
          .get(booking.service_id, tailorId) as { user_id: number } | undefined
        if (!target) throw new ApiError(400, 'That tailor does not offer this service.')
        try {
          transaction((tx) => {
            tx.prepare("UPDATE bookings SET tailor_id = ?, updated_at = datetime('now') WHERE id = ?").run(tailorId, booking.id)
            tx.prepare("INSERT INTO booking_status_history (booking_id, status, changed_by, note) VALUES (?, ?, ?, 'Tailor reassigned')").run(
              booking.id,
              booking.status,
              user.id,
            )
          })
        } catch (err) {
          if (isSlotConflict(err)) throw new ApiError(409, 'That tailor is already booked for this slot.')
          throw err
        }
        notify(target.user_id, 'New appointment assigned', `${booking.booking_code} on ${formatDate(booking.appointment_date)} at ${formatSlot(booking.time_slot)}.`)
        break
      }

      default:
        throw new ApiError(400, 'Unknown action.')
    }

    return ok({ booking: getBookingForUser(booking.booking_code, user) })
  })
}
