import { getDb } from './db'
import type { Booking, Measurement, Service, SessionUser, Tailor } from './domain'

export function listServices(includeInactive = false): Service[] {
  const sql = `SELECT * FROM services ${includeInactive ? '' : 'WHERE active = 1'} ORDER BY id`
  return getDb().prepare(sql).all() as unknown as Service[]
}

export function getService(id: number): Service | undefined {
  return getDb().prepare('SELECT * FROM services WHERE id = ?').get(id) as unknown as Service | undefined
}

export function listTailors(): Tailor[] {
  const rows = getDb()
    .prepare(
      `SELECT t.id, t.user_id, u.name, u.email, t.specialty, t.experience_years, t.bio, t.image,
              ROUND(AVG(r.rating), 1) AS rating, COUNT(r.id) AS review_count,
              (SELECT GROUP_CONCAT(service_id) FROM tailor_services ts WHERE ts.tailor_id = t.id) AS service_ids
       FROM tailors t
       JOIN users u ON u.id = t.user_id
       LEFT JOIN reviews r ON r.tailor_id = t.id
       WHERE t.active = 1
       GROUP BY t.id
       ORDER BY t.id`,
    )
    .all() as unknown as (Omit<Tailor, 'service_ids'> & { service_ids: string | null })[]
  return rows.map((r) => ({ ...r, service_ids: r.service_ids ? r.service_ids.split(',').map(Number) : [] }))
}

const BOOKING_SELECT = `
  SELECT b.*, c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone,
         tu.name AS tailor_name, s.name AS service_name, s.image AS service_image,
         m.profile_name AS measurement_name,
         p.status AS payment_status, p.method AS payment_method, p.transaction_ref,
         r.rating AS review_rating
  FROM bookings b
  JOIN users c ON c.id = b.customer_id
  JOIN tailors t ON t.id = b.tailor_id
  JOIN users tu ON tu.id = t.user_id
  JOIN services s ON s.id = b.service_id
  LEFT JOIN measurements m ON m.id = b.measurement_id
  LEFT JOIN payments p ON p.booking_id = b.id
  LEFT JOIN reviews r ON r.booking_id = b.id`

export function listBookingsFor(user: SessionUser): Booking[] {
  const db = getDb()
  if (user.role === 'admin') {
    return db.prepare(`${BOOKING_SELECT} ORDER BY b.appointment_date DESC, b.time_slot DESC`).all() as unknown as Booking[]
  }
  if (user.role === 'tailor') {
    return db
      .prepare(`${BOOKING_SELECT} WHERE b.tailor_id = ? ORDER BY b.appointment_date DESC, b.time_slot DESC`)
      .all(user.tailor_id ?? -1) as unknown as Booking[]
  }
  return db
    .prepare(`${BOOKING_SELECT} WHERE b.customer_id = ? ORDER BY b.appointment_date DESC, b.time_slot DESC`)
    .all(user.id) as unknown as Booking[]
}

export function getBookingForUser(code: string, user: SessionUser): Booking | undefined {
  const booking = getDb().prepare(`${BOOKING_SELECT} WHERE b.booking_code = ?`).get(code) as unknown as Booking | undefined
  if (!booking) return undefined
  if (user.role === 'admin') return booking
  if (user.role === 'tailor' && booking.tailor_id === user.tailor_id) return booking
  if (user.role === 'customer' && booking.customer_id === user.id) return booking
  return undefined
}

export function getBookingHistory(bookingId: number) {
  return getDb()
    .prepare('SELECT status, note, created_at FROM booking_status_history WHERE booking_id = ? ORDER BY created_at, id')
    .all(bookingId) as unknown as { status: string; note: string; created_at: string }[]
}

export function getMeasurementsFor(userId: number): Measurement[] {
  return getDb()
    .prepare('SELECT * FROM measurements WHERE user_id = ? ORDER BY updated_at DESC')
    .all(userId) as unknown as Measurement[]
}

export function takenSlots(tailorId: number, date: string) {
  const rows = getDb()
    .prepare("SELECT time_slot FROM bookings WHERE tailor_id = ? AND appointment_date = ? AND status <> 'cancelled'")
    .all(tailorId, date) as unknown as { time_slot: string }[]
  return rows.map((r) => r.time_slot)
}

export function notify(userId: number, title: string, message: string) {
  getDb().prepare('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)').run(userId, title, message)
}

export function listReviews(limit = 6) {
  return getDb()
    .prepare(
      `SELECT r.rating, r.comment, r.created_at, c.name AS customer_name, s.name AS service_name, tu.name AS tailor_name
       FROM reviews r
       JOIN users c ON c.id = r.customer_id
       JOIN bookings b ON b.id = r.booking_id
       JOIN services s ON s.id = b.service_id
       JOIN tailors t ON t.id = r.tailor_id
       JOIN users tu ON tu.id = t.user_id
       WHERE r.comment <> ''
       ORDER BY r.created_at DESC LIMIT ?`,
    )
    .all(limit) as unknown as { rating: number; comment: string; customer_name: string; service_name: string; tailor_name: string }[]
}

export function publicStats() {
  const db = getDb()
  const delivered = db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE status = 'delivered'").get() as { n: number }
  const rating = db.prepare('SELECT ROUND(AVG(rating), 1) AS r FROM reviews').get() as { r: number | null }
  const customers = db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'customer'").get() as { n: number }
  return { delivered: delivered.n, rating: rating.r ?? 5, customers: customers.n }
}

export function adminStats() {
  const db = getDb()
  const one = <T>(sql: string) => db.prepare(sql).get() as T
  const totals = one<{ bookings: number; active: number; pending: number; revenue: number }>(
    `SELECT COUNT(*) AS bookings,
            SUM(CASE WHEN status IN ('confirmed','in_progress','ready') THEN 1 ELSE 0 END) AS active,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
            (SELECT COALESCE(SUM(amount),0) FROM payments WHERE status = 'paid') AS revenue
     FROM bookings`,
  )
  const customers = one<{ n: number }>("SELECT COUNT(*) AS n FROM users WHERE role = 'customer'").n
  const avgRating = one<{ r: number | null }>('SELECT ROUND(AVG(rating),1) AS r FROM reviews').r
  const monthly = db
    .prepare(
      `SELECT substr(appointment_date, 1, 7) AS month,
              COUNT(*) AS bookings,
              SUM(CASE WHEN b.status <> 'cancelled' THEN b.total_amount ELSE 0 END) AS revenue
       FROM bookings b
       WHERE appointment_date >= date('now', '-6 months')
       GROUP BY month ORDER BY month`,
    )
    .all() as unknown as { month: string; bookings: number; revenue: number }[]
  const byStatus = db
    .prepare('SELECT status, COUNT(*) AS count FROM bookings GROUP BY status')
    .all() as unknown as { status: string; count: number }[]
  const byService = db
    .prepare(
      `SELECT s.name, COUNT(b.id) AS count, COALESCE(SUM(CASE WHEN b.status <> 'cancelled' THEN b.total_amount END),0) AS revenue
       FROM services s LEFT JOIN bookings b ON b.service_id = s.id
       GROUP BY s.id ORDER BY count DESC`,
    )
    .all() as unknown as { name: string; count: number; revenue: number }[]
  const tailorPerformance = db
    .prepare(
      `SELECT u.name, COUNT(b.id) AS bookings,
              SUM(CASE WHEN b.status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
              (SELECT ROUND(AVG(rating),1) FROM reviews r WHERE r.tailor_id = t.id) AS rating
       FROM tailors t JOIN users u ON u.id = t.user_id
       LEFT JOIN bookings b ON b.tailor_id = t.id
       GROUP BY t.id`,
    )
    .all() as unknown as { name: string; bookings: number; delivered: number; rating: number | null }[]
  return {
    totals: { ...totals, active: totals.active ?? 0, pending: totals.pending ?? 0, customers, avgRating },
    monthly,
    byStatus,
    byService,
    tailorPerformance,
  }
}
