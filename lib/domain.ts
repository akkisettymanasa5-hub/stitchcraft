export type Role = 'customer' | 'tailor' | 'admin'

export const BOOKING_STATUSES = [
  'pending',
  'confirmed',
  'in_progress',
  'ready',
  'delivered',
  'cancelled',
] as const
export type BookingStatus = (typeof BOOKING_STATUSES)[number]

export const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  in_progress: 'In Stitching',
  ready: 'Ready for Pickup',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export const PROGRESS_FLOW: BookingStatus[] = ['pending', 'confirmed', 'in_progress', 'ready', 'delivered']

export const NEXT_STATUS: Partial<Record<BookingStatus, BookingStatus>> = {
  pending: 'confirmed',
  confirmed: 'in_progress',
  in_progress: 'ready',
  ready: 'delivered',
}

export const TIME_SLOTS = ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'] as const

export const HOME_VISIT_FEE = 299
export const EXPRESS_MULTIPLIER = 0.4
export const STUDIO_FABRIC_RATE = 0.35

export const MEASUREMENT_FIELDS = [
  { key: 'chest', label: 'Chest / Bust' },
  { key: 'waist', label: 'Waist' },
  { key: 'hips', label: 'Hips' },
  { key: 'shoulder', label: 'Shoulder' },
  { key: 'sleeve', label: 'Sleeve Length' },
  { key: 'neck', label: 'Neck' },
  { key: 'length', label: 'Garment Length' },
  { key: 'inseam', label: 'Inseam' },
] as const
export type MeasurementKey = (typeof MEASUREMENT_FIELDS)[number]['key']

export interface PriceInput {
  basePrice: number
  quantity: number
  express: boolean
  homeVisit: boolean
  studioFabric: boolean
}

export function computePrice({ basePrice, quantity, express, homeVisit, studioFabric }: PriceInput) {
  const garments = basePrice * quantity
  const expressFee = express ? Math.round(garments * EXPRESS_MULTIPLIER) : 0
  const fabricFee = studioFabric ? Math.round(garments * STUDIO_FABRIC_RATE) : 0
  const visitFee = homeVisit ? HOME_VISIT_FEE : 0
  return { garments, expressFee, fabricFee, visitFee, total: garments + expressFee + fabricFee + visitFee }
}

export function estimatedDeliveryDays(deliveryDays: number, express: boolean) {
  return express ? Math.max(1, Math.ceil(deliveryDays / 2)) : deliveryDays
}

export function formatINR(value: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
}

export function toISODate(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addDays(iso: string, days: number) {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

export function formatDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatSlot(slot: string) {
  const [h, m] = slot.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 === 0 ? 12 : h % 12
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`
}

export interface Service {
  id: number
  name: string
  slug: string
  category: string
  description: string
  image: string
  base_price: number
  delivery_days: number
  active: number
}

export interface Tailor {
  id: number
  user_id: number
  name: string
  email: string
  specialty: string
  experience_years: number
  bio: string
  image: string
  rating: number | null
  review_count: number
  service_ids: number[]
}

export interface Measurement {
  id: number
  user_id: number
  profile_name: string
  gender: string
  chest: number | null
  waist: number | null
  hips: number | null
  shoulder: number | null
  sleeve: number | null
  neck: number | null
  length: number | null
  inseam: number | null
  notes: string
  updated_at: string
}

export interface Booking {
  id: number
  booking_code: string
  customer_id: number
  customer_name: string
  customer_email: string
  customer_phone: string | null
  tailor_id: number
  tailor_name: string
  service_id: number
  service_name: string
  service_image: string
  measurement_id: number | null
  measurement_name: string | null
  appointment_date: string
  time_slot: string
  service_mode: 'studio' | 'home_visit'
  fabric_source: 'own' | 'studio'
  express: number
  quantity: number
  notes: string
  total_amount: number
  status: BookingStatus
  estimated_delivery: string
  created_at: string
  payment_status: 'pending' | 'paid' | 'refunded' | null
  payment_method: string | null
  transaction_ref: string | null
  review_rating: number | null
}

export interface Notification {
  id: number
  title: string
  message: string
  is_read: number
  created_at: string
}

export interface SessionUser {
  id: number
  name: string
  email: string
  phone: string | null
  role: Role
  tailor_id: number | null
}
