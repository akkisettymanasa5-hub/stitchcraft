import { ApiError, handle, int, ok, readJson, requireUser, str } from '@/lib/api'
import { getCurrentUser } from '@/lib/auth'
import { getDb } from '@/lib/db'
import { listServices } from '@/lib/queries'

export function GET(req: Request) {
  return handle(async () => {
    const all = new URL(req.url).searchParams.get('all') === '1'
    const user = all ? await getCurrentUser() : null
    return ok({ services: listServices(all && user?.role === 'admin') })
  })
}

const IMAGE_CHOICES = new Set([
  '/images/service-suit.png',
  '/images/service-shirt.png',
  '/images/service-blouse.png',
  '/images/service-bridal.png',
  '/images/service-kurta.png',
  '/images/service-sherwani.png',
  '/images/service-dress.png',
  '/images/service-alterations.png',
])

export function POST(req: Request) {
  return handle(async () => {
    await requireUser(['admin'])
    const body = await readJson(req)
    const name = str(body.name, { required: true, max: 60, field: 'Name' })
    const category = str(body.category, { required: true, max: 30, field: 'Category' })
    const description = str(body.description, { required: true, max: 400, field: 'Description' })
    const image = str(body.image, { required: true, max: 100, field: 'Image' })
    if (!IMAGE_CHOICES.has(image)) throw new ApiError(400, 'Please choose one of the studio images.')
    const basePrice = int(body.base_price, { min: 1, max: 1_000_000, field: 'Price' })
    const deliveryDays = int(body.delivery_days, { min: 1, max: 90, field: 'Delivery days' })
    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now().toString(36)}`
    const db = getDb()
    const res = db
      .prepare('INSERT INTO services (name, slug, category, description, image, base_price, delivery_days) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(name, slug, category, description, image, basePrice, deliveryDays)
    const serviceId = Number(res.lastInsertRowid)
    db.prepare('INSERT INTO tailor_services (tailor_id, service_id) SELECT id, ? FROM tailors').run(serviceId)
    return ok({ id: serviceId }, 201)
  })
}
