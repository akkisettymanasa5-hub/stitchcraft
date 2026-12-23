import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'
import { hashPassword } from './password'
import { addDays, computePrice, estimatedDeliveryDays, TIME_SLOTS, toISODate } from './domain'

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','tailor','admin')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS tailors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    specialty TEXT NOT NULL,
    experience_years INTEGER NOT NULL DEFAULT 0,
    bio TEXT NOT NULL DEFAULT '',
    image TEXT NOT NULL DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    image TEXT NOT NULL,
    base_price INTEGER NOT NULL CHECK (base_price > 0),
    delivery_days INTEGER NOT NULL CHECK (delivery_days > 0),
    active INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS tailor_services (
    tailor_id INTEGER NOT NULL REFERENCES tailors(id) ON DELETE CASCADE,
    service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    PRIMARY KEY (tailor_id, service_id)
  )`,
  `CREATE TABLE IF NOT EXISTS measurements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    profile_name TEXT NOT NULL,
    gender TEXT NOT NULL DEFAULT 'unspecified',
    chest REAL, waist REAL, hips REAL, shoulder REAL, sleeve REAL, neck REAL, length REAL, inseam REAL,
    notes TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_code TEXT NOT NULL UNIQUE,
    customer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tailor_id INTEGER NOT NULL REFERENCES tailors(id),
    service_id INTEGER NOT NULL REFERENCES services(id),
    measurement_id INTEGER REFERENCES measurements(id) ON DELETE SET NULL,
    appointment_date TEXT NOT NULL,
    time_slot TEXT NOT NULL,
    service_mode TEXT NOT NULL DEFAULT 'studio' CHECK (service_mode IN ('studio','home_visit')),
    fabric_source TEXT NOT NULL DEFAULT 'own' CHECK (fabric_source IN ('own','studio')),
    express INTEGER NOT NULL DEFAULT 0,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 10),
    notes TEXT NOT NULL DEFAULT '',
    total_amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','in_progress','ready','delivered','cancelled')),
    estimated_delivery TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ux_bookings_tailor_slot
    ON bookings (tailor_id, appointment_date, time_slot) WHERE status <> 'cancelled'`,
  `CREATE INDEX IF NOT EXISTS ix_bookings_customer ON bookings (customer_id)`,
  `CREATE TABLE IF NOT EXISTS booking_status_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    status TEXT NOT NULL,
    changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
    amount INTEGER NOT NULL,
    method TEXT NOT NULL DEFAULT 'pay_at_studio',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','refunded')),
    transaction_ref TEXT,
    paid_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
    customer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tailor_id INTEGER NOT NULL REFERENCES tailors(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`,
]

function resolveDbPath() {
  if (process.env.VERCEL) return '/tmp/stitchcraft.db'
  const dir = path.join(process.cwd(), 'data')
  fs.mkdirSync(dir, { recursive: true })
  return path.join(dir, 'stitchcraft.db')
}

const globalForDb = globalThis as unknown as { __stitchcraftDb?: DatabaseSync }

export function getDb() {
  if (!globalForDb.__stitchcraftDb) {
    const db = new DatabaseSync(resolveDbPath())
    db.exec('PRAGMA journal_mode = WAL')
    db.exec('PRAGMA foreign_keys = ON')
    db.exec('PRAGMA busy_timeout = 5000')
    for (const stmt of SCHEMA) db.exec(stmt)
    const row = db.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number }
    if (row.n === 0) seed(db)
    globalForDb.__stitchcraftDb = db
  }
  return globalForDb.__stitchcraftDb
}

export function transaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb()
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn(db)
    db.exec('COMMIT')
    return result
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}

export function generateBookingCode(db: DatabaseSync) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  for (let attempt = 0; attempt < 10; attempt++) {
    const bytes = crypto.getRandomValues(new Uint8Array(6))
    const suffix = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
    const code = `SC-${suffix}`
    const exists = db.prepare('SELECT 1 FROM bookings WHERE booking_code = ?').get(code)
    if (!exists) return code
  }
  throw new Error('Could not generate a unique booking code')
}

function seed(db: DatabaseSync) {
  db.exec('BEGIN')
  try {
    const insertUser = db.prepare('INSERT INTO users (name, email, phone, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    const now = new Date()
    const daysAgo = (n: number) => {
      const d = new Date(now)
      d.setDate(d.getDate() - n)
      return d.toISOString().replace('T', ' ').slice(0, 19)
    }

    insertUser.run('Studio Admin', 'admin@stitchcraft.com', '+91 98000 00001', hashPassword('admin123'), 'admin', daysAgo(200))

    const services = [
      ['Bespoke Suit', 'bespoke-suit', 'Menswear', 'Hand-cut three-piece suit drafted from your own pattern, with canvassed chest, hand-padded lapels and up to three fittings.', '/images/service-suit.png', 18999, 14],
      ['Custom Dress Shirt', 'custom-dress-shirt', 'Menswear', 'Made-to-measure shirt in premium Egyptian cotton with your choice of collar, cuff and mother-of-pearl buttons.', '/images/service-shirt.png', 2499, 5],
      ['Designer Blouse', 'designer-blouse', 'Womenswear', 'Precisely fitted saree blouse with custom necklines, princess cuts and optional hand embroidery.', '/images/service-blouse.png', 1899, 6],
      ['Bridal Lehenga', 'bridal-lehenga', 'Bridal', 'Couture bridal lehenga with zardozi work, can-can layering and a dedicated designer from sketch to final drape.', '/images/service-bridal.png', 34999, 21],
      ['Tailored Kurta', 'tailored-kurta', 'Ethnic', 'Clean-lined linen or cotton kurta cut to your measurements, with tonal embroidery options.', '/images/service-kurta.png', 2199, 5],
      ['Royal Sherwani', 'royal-sherwani', 'Bridal', 'Structured groom sherwani in brocade or raw silk, hand-finished with embroidered collar and buttons.', '/images/service-sherwani.png', 24999, 18],
      ['Evening Gown', 'evening-gown', 'Womenswear', 'Floor-length gown sculpted in satin, crepe or chiffon with internal corsetry for a flawless silhouette.', '/images/service-dress.png', 12999, 12],
      ['Alterations & Fitting', 'alterations', 'Alterations', 'Hemming, tapering, resizing and repairs for any garment, finished by hand and pressed before return.', '/images/service-alterations.png', 399, 2],
    ] as const
    const insertService = db.prepare('INSERT INTO services (name, slug, category, description, image, base_price, delivery_days) VALUES (?, ?, ?, ?, ?, ?, ?)')
    for (const s of services) insertService.run(...s)

    const tailorSeeds = [
      { name: 'Rajesh Malhotra', email: 'rajesh@stitchcraft.com', specialty: 'Menswear & Suiting', years: 22, bio: 'Trained on Savile Row patterns, Rajesh drafts every suit by hand and is known for sharp shoulders and clean drape.', image: '/images/tailor-1.png', services: [1, 2, 5, 6, 8] },
      { name: 'Ananya Rao', email: 'ananya@stitchcraft.com', specialty: 'Womenswear & Bridal', years: 9, bio: 'Ananya blends contemporary cuts with traditional embroidery, specialising in blouses, lehengas and gowns.', image: '/images/tailor-2.png', services: [3, 4, 5, 7, 8] },
      { name: 'Meera Iyer', email: 'meera@stitchcraft.com', specialty: 'Couture & Alterations', years: 30, bio: 'Three decades of couture experience. Meera handles complex restructures and every service in the studio.', image: '/images/tailor-3.png', services: [1, 2, 3, 4, 5, 6, 7, 8] },
    ]
    const insertTailor = db.prepare('INSERT INTO tailors (user_id, specialty, experience_years, bio, image) VALUES (?, ?, ?, ?, ?)')
    const insertTailorService = db.prepare('INSERT INTO tailor_services (tailor_id, service_id) VALUES (?, ?)')
    const tailorPassword = hashPassword('tailor123')
    tailorSeeds.forEach((t, i) => {
      const u = insertUser.run(t.name, t.email, `+91 98000 0001${i}`, tailorPassword, 'tailor', daysAgo(190))
      const tr = insertTailor.run(Number(u.lastInsertRowid), t.specialty, t.years, t.bio, t.image)
      for (const sid of t.services) insertTailorService.run(Number(tr.lastInsertRowid), sid)
    })

    const customerPassword = hashPassword('customer123')
    const customers = [
      ['Priya Sharma', 'customer@stitchcraft.com', '+91 98111 22334'],
      ['Arjun Mehta', 'arjun@example.com', '+91 98222 33445'],
      ['Kavya Nair', 'kavya@example.com', '+91 98333 44556'],
      ['Rohan Kapoor', 'rohan@example.com', '+91 98444 55667'],
      ['Sneha Reddy', 'sneha@example.com', '+91 98555 66778'],
      ['Vikram Singh', 'vikram@example.com', '+91 98666 77889'],
    ]
    const customerIds = customers.map(([name, email, phone], i) =>
      Number(insertUser.run(name, email, phone, customerPassword, 'customer', daysAgo(180 - i * 20)).lastInsertRowid),
    )

    const insertMeasurement = db.prepare(
      'INSERT INTO measurements (user_id, profile_name, gender, chest, waist, hips, shoulder, sleeve, neck, length, inseam, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
    insertMeasurement.run(customerIds[0], 'My Everyday Fit', 'female', 34, 28, 37, 14.5, 22, 13, 15, 29, 'Prefers a slightly relaxed fit at the waist.')
    insertMeasurement.run(customerIds[0], 'Wedding Outfit', 'female', 34.5, 27.5, 37, 14.5, 10, 13, 42, 0, 'Lehenga length with 2 inch heels.')
    insertMeasurement.run(customerIds[1], 'Suit Measurements', 'male', 40, 34, 39, 18, 25, 15.5, 30, 32, 'Slim fit, half-break trousers.')

    const insertBooking = db.prepare(
      `INSERT INTO bookings (booking_code, customer_id, tailor_id, service_id, measurement_id, appointment_date, time_slot, service_mode, fabric_source, express, quantity, notes, total_amount, status, estimated_delivery, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    const insertHistory = db.prepare('INSERT INTO booking_status_history (booking_id, status, note, created_at) VALUES (?, ?, ?, ?)')
    const insertPayment = db.prepare('INSERT INTO payments (booking_id, amount, method, status, transaction_ref, paid_at) VALUES (?, ?, ?, ?, ?, ?)')
    const insertReview = db.prepare('INSERT INTO reviews (booking_id, customer_id, tailor_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?)')

    const comments = [
      'The fit was perfect on the first trial. Truly bespoke craftsmanship.',
      'Booking was effortless and my blouse came out exactly like the reference.',
      'Delivered ahead of schedule and the finishing is immaculate.',
      'Best tailoring experience I have had. The measurements profile saved so much time.',
      'Beautiful embroidery and great communication throughout.',
      'My wedding sherwani got so many compliments. Worth every rupee.',
    ]

    let state = 42
    const rand = () => {
      state = (state * 1103515245 + 12345) % 2147483648
      return state / 2147483648
    }
    const taken = new Set<string>()
    const today = toISODate(now)
    const tailorServiceMap = tailorSeeds.map((t) => t.services)

    for (let i = 0; i < 46; i++) {
      const offset = i < 38 ? -Math.floor(rand() * 170) - 3 : Math.floor(rand() * 12) + 1
      let date = addDays(today, offset)
      if (new Date(date).getDay() === 0) date = addDays(date, 1)
      const tailorIdx = Math.floor(rand() * 3)
      const svcList = tailorServiceMap[tailorIdx]
      const serviceId = svcList[Math.floor(rand() * svcList.length)]
      const svc = services[serviceId - 1]
      const slot = TIME_SLOTS[Math.floor(rand() * TIME_SLOTS.length)]
      const key = `${tailorIdx}-${date}-${slot}`
      if (taken.has(key)) continue
      taken.add(key)
      const customerId = customerIds[Math.floor(rand() * customerIds.length)]
      const express = rand() > 0.8
      const homeVisit = rand() > 0.7
      const studioFabric = rand() > 0.6
      const quantity = serviceId === 2 || serviceId === 8 ? 1 + Math.floor(rand() * 3) : 1
      const total = computePrice({ basePrice: svc[5], quantity, express, homeVisit, studioFabric }).total
      let status: string
      if (offset > 0) status = rand() > 0.4 ? 'confirmed' : 'pending'
      else if (offset > -10) status = ['in_progress', 'ready', 'confirmed'][Math.floor(rand() * 3)]
      else status = rand() > 0.12 ? 'delivered' : 'cancelled'
      const createdAt = `${addDays(date, -3)} 10:00:00`
      const res = insertBooking.run(
        generateBookingCode(db), customerId, tailorIdx + 1, serviceId, null, date, slot,
        homeVisit ? 'home_visit' : 'studio', studioFabric ? 'studio' : 'own', express ? 1 : 0, quantity, '',
        total, status, addDays(date, estimatedDeliveryDays(svc[6], express)), createdAt, createdAt,
      )
      const bookingId = Number(res.lastInsertRowid)
      insertHistory.run(bookingId, 'pending', 'Booking placed', createdAt)
      if (status !== 'pending' && status !== 'cancelled') {
        const flow = ['confirmed', 'in_progress', 'ready', 'delivered']
        for (const st of flow.slice(0, flow.indexOf(status) + 1)) insertHistory.run(bookingId, st, '', `${date} 12:00:00`)
      }
      if (status === 'cancelled') insertHistory.run(bookingId, 'cancelled', 'Cancelled by customer', createdAt)
      const paid = status === 'delivered' || (status !== 'cancelled' && status !== 'pending' && rand() > 0.4)
      insertPayment.run(bookingId, total, paid ? 'card' : 'pay_at_studio', paid ? 'paid' : status === 'cancelled' ? 'refunded' : 'pending', paid ? `TXN${100000 + i}` : null, paid ? createdAt : null)
      if (status === 'delivered' && rand() > 0.35) {
        insertReview.run(bookingId, customerId, tailorIdx + 1, rand() > 0.25 ? 5 : 4, comments[Math.floor(rand() * comments.length)], `${addDays(date, 2)} 18:00:00`)
      }
    }

    const insertNotification = db.prepare('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)')
    insertNotification.run(customerIds[0], 'Welcome to STITCHCRAFT', 'Your measurement profiles are saved. Reuse them on your next booking for a faster checkout.')
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}
