import { ApiError } from './api'
import { addDays, TIME_SLOTS, toISODate } from './domain'

export const MAX_ADVANCE_DAYS = 60

export function assertBookableSlot(date: unknown, slot: unknown) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ApiError(400, 'Please choose a valid date.')
  if (typeof slot !== 'string' || !(TIME_SLOTS as readonly string[]).includes(slot)) {
    throw new ApiError(400, 'Please choose a valid time slot.')
  }
  const today = toISODate(new Date())
  if (date < today) throw new ApiError(400, 'Appointments cannot be booked in the past.')
  if (date > addDays(today, MAX_ADVANCE_DAYS)) throw new ApiError(400, `Appointments can be booked up to ${MAX_ADVANCE_DAYS} days ahead.`)
  const [y, m, d] = date.split('-').map(Number)
  if (new Date(y, m - 1, d).getDay() === 0) throw new ApiError(400, 'The studio is closed on Sundays.')
  if (date === today) {
    const [h] = slot.split(':').map(Number)
    if (h <= new Date().getHours()) throw new ApiError(400, 'That time slot has already passed today.')
  }
  return { date, slot }
}

export function isSlotConflict(err: unknown) {
  return err instanceof Error && /UNIQUE constraint failed: bookings\.tailor_id/.test(err.message)
}

function luhn(num: string) {
  let sum = 0
  let double = false
  for (let i = num.length - 1; i >= 0; i--) {
    let digit = Number(num[i])
    if (double) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    double = !double
  }
  return sum % 10 === 0
}

export function simulateCardPayment(card: unknown) {
  if (!card || typeof card !== 'object') throw new ApiError(400, 'Card details are required.')
  const c = card as Record<string, unknown>
  const number = typeof c.number === 'string' ? c.number.replace(/\s+/g, '') : ''
  const expiry = typeof c.expiry === 'string' ? c.expiry.trim() : ''
  const cvc = typeof c.cvc === 'string' ? c.cvc.trim() : ''
  const name = typeof c.name === 'string' ? c.name.trim() : ''
  if (!name || name.length > 80) throw new ApiError(400, 'Please enter the name on the card.')
  if (!/^\d{16}$/.test(number) || !luhn(number)) throw new ApiError(400, 'Please enter a valid 16-digit card number.')
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry)
  if (!match) throw new ApiError(400, 'Expiry must be in MM/YY format.')
  const month = Number(match[1])
  const year = 2000 + Number(match[2])
  const now = new Date()
  if (month < 1 || month > 12 || year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) {
    throw new ApiError(400, 'This card has expired.')
  }
  if (!/^\d{3,4}$/.test(cvc)) throw new ApiError(400, 'Please enter a valid CVC.')
  if (number.endsWith('0002')) throw new ApiError(402, 'Payment declined by the issuing bank (demo decline card).')
  const ref = `TXN${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1000)}`
  return { ref, last4: number.slice(-4) }
}
