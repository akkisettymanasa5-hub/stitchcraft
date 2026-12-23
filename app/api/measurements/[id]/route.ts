import { ApiError, handle, int, ok, readJson, requireUser } from '@/lib/api'
import { getDb } from '@/lib/db'
import { parseMeasurement } from '@/lib/measurement-input'

type Ctx = { params: Promise<{ id: string }> }

export function PATCH(req: Request, ctx: Ctx) {
  return handle(async () => {
    const user = await requireUser(['customer'])
    const id = int((await ctx.params).id, { min: 1, field: 'Profile' })
    const parsed = parseMeasurement(await readJson(req))
    const v = parsed.values
    const res = getDb()
      .prepare(
        `UPDATE measurements SET profile_name = ?, gender = ?, chest = ?, waist = ?, hips = ?, shoulder = ?, sleeve = ?, neck = ?,
           length = ?, inseam = ?, notes = ?, updated_at = datetime('now')
         WHERE id = ? AND user_id = ?`,
      )
      .run(parsed.profile_name, parsed.gender, v.chest, v.waist, v.hips, v.shoulder, v.sleeve, v.neck, v.length, v.inseam, parsed.notes, id, user.id)
    if (res.changes === 0) throw new ApiError(404, 'Measurement profile not found.')
    return ok({ success: true })
  })
}

export function DELETE(_req: Request, ctx: Ctx) {
  return handle(async () => {
    const user = await requireUser(['customer'])
    const id = int((await ctx.params).id, { min: 1, field: 'Profile' })
    const res = getDb().prepare('DELETE FROM measurements WHERE id = ? AND user_id = ?').run(id, user.id)
    if (res.changes === 0) throw new ApiError(404, 'Measurement profile not found.')
    return ok({ success: true })
  })
}
