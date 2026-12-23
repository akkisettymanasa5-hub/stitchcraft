import { ApiError, handle, int, ok, readJson, requireUser, str } from '@/lib/api'
import { getDb } from '@/lib/db'
import { getService } from '@/lib/queries'

export function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await requireUser(['admin'])
    const id = int((await ctx.params).id, { min: 1, field: 'Service' })
    const current = getService(id)
    if (!current) throw new ApiError(404, 'Service not found.')
    const body = await readJson(req)
    const next = {
      name: body.name !== undefined ? str(body.name, { required: true, max: 60, field: 'Name' }) : current.name,
      description:
        body.description !== undefined ? str(body.description, { required: true, max: 400, field: 'Description' }) : current.description,
      base_price: body.base_price !== undefined ? int(body.base_price, { min: 1, max: 1_000_000, field: 'Price' }) : current.base_price,
      delivery_days:
        body.delivery_days !== undefined ? int(body.delivery_days, { min: 1, max: 90, field: 'Delivery days' }) : current.delivery_days,
      active: body.active !== undefined ? (body.active === true ? 1 : 0) : current.active,
    }
    getDb()
      .prepare('UPDATE services SET name = ?, description = ?, base_price = ?, delivery_days = ?, active = ? WHERE id = ?')
      .run(next.name, next.description, next.base_price, next.delivery_days, next.active, id)
    return ok({ service: getService(id) })
  })
}
