import { ApiError, handle, int, ok, readJson, requireUser, str } from '@/lib/api'
import { assertBookableSlot, isSlotConflict, simulateCardPayment } from '@/lib/booking-rules'
import { generateBookingCode, getDb, transaction } from '@/lib/db'
import { addDays, computePrice, estimatedDeliveryDays, formatDate, formatSlot } from '@/lib/domain'
import { getService, listBookingsFor, notify } from '@/lib/queries'

export function GET() {
  return handle(async () => {
    const user = await requireUser()
    return ok({ bookings: listBookingsFor(user) })
  })
}

export function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser(['customer'])
    const body = await readJson(req)

    const serviceId = int(body.serviceId, { min: 1, field: 'Service' })
    const tailorId = int(body.tailorId, { min: 1, field: 'Tailor' })
    const quantity = int(body.quantity ?? 1, { min: 1, max: 10, field: 'Quantity' })
    const { date, slot } = assertBookableSlot(body.date, body.slot)
    const serviceMode = body.serviceMode === 'home_visit' ? 'home_visit' : 'studio'
    const fabricSource = body.fabricSource === 'studio' ? 'studio' : 'own'
    const express = body.express === true
    const notes = str(body.notes, { max: 500, field: 'Notes' })
    const paymentMethod = body.paymentMethod === 'card' ? 'card' : 'pay_at_studio'

    const service = getService(serviceId)
    if (!service || !service.active) throw new ApiError(404, 'This service is not available.')
    const db = getDb()
    const tailor = db
      .prepare(
        `SELECT t.id, t.user_id, u.name FROM tailors t JOIN users u ON u.id = t.user_id
         JOIN tailor_services ts ON ts.tailor_id = t.id AND ts.service_id = ?
         WHERE t.id = ? AND t.active = 1`,
      )
      .get(serviceId, tailorId) as { id: number; user_id: number; name: string } | undefined
    if (!tailor) throw new ApiError(400, 'This tailor does not offer the selected service.')

    let measurementId: number | null = null
    if (body.measurementId !== undefined && body.measurementId !== null && body.measurementId !== '') {
      measurementId = int(body.measurementId, { min: 1, field: 'Measurement profile' })
      const owned = db.prepare('SELECT 1 FROM measurements WHERE id = ? AND user_id = ?').get(measurementId, user.id)
      if (!owned) throw new ApiError(400, 'Measurement profile not found.')
    }

    const price = computePrice({
      basePrice: service.base_price,
      quantity,
      express,
      homeVisit: serviceMode === 'home_visit',
      studioFabric: fabricSource === 'studio',
    })
    const estimatedDelivery = addDays(date, estimatedDeliveryDays(service.delivery_days, express))

    const conflict = db
      .prepare("SELECT 1 FROM bookings WHERE tailor_id = ? AND appointment_date = ? AND time_slot = ? AND status <> 'cancelled'")
      .get(tailorId, date, slot)
    if (conflict) throw new ApiError(409, 'This time slot was just booked. Please choose another slot.')

    const payment = paymentMethod === 'card' ? simulateCardPayment(body.card) : null

    let code: string
    try {
      code = transaction((tx) => {
        const bookingCode = generateBookingCode(tx)
        const res = tx
          .prepare(
            `INSERT INTO bookings (booking_code, customer_id, tailor_id, service_id, measurement_id, appointment_date, time_slot,
               service_mode, fabric_source, express, quantity, notes, total_amount, status, estimated_delivery)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
          )
          .run(bookingCode, user.id, tailorId, serviceId, measurementId, date, slot, serviceMode, fabricSource, express ? 1 : 0, quantity, notes, price.total, estimatedDelivery)
        const bookingId = Number(res.lastInsertRowid)
        tx.prepare("INSERT INTO booking_status_history (booking_id, status, changed_by, note) VALUES (?, 'pending', ?, 'Booking placed')").run(bookingId, user.id)
        tx.prepare(
          `INSERT INTO payments (booking_id, amount, method, status, transaction_ref, paid_at)
           VALUES (?, ?, ?, ?, ?, ${payment ? "datetime('now')" : 'NULL'})`,
        ).run(bookingId, price.total, payment ? `card •••• ${payment.last4}` : 'pay_at_studio', payment ? 'paid' : 'pending', payment?.ref ?? null)
        return bookingCode
      })
    } catch (err) {
      if (isSlotConflict(err)) throw new ApiError(409, 'This time slot was just booked. Please choose another slot.')
      throw err
    }

    notify(user.id, 'Booking received', `${service.name} with ${tailor.name} on ${formatDate(date)} at ${formatSlot(slot)}. Booking ID ${code}.`)
    notify(tailor.user_id, 'New appointment', `${user.name} booked ${service.name} on ${formatDate(date)} at ${formatSlot(slot)} (${code}).`)
    return ok({ bookingCode: code, total: price.total, paymentStatus: payment ? 'paid' : 'pending' }, 201)
  })
}
