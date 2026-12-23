import { ApiError, handle, ok, readJson, requireUser } from '@/lib/api'
import { getDb } from '@/lib/db'
import { parseMeasurement } from '@/lib/measurement-input'
import { getMeasurementsFor } from '@/lib/queries'

export function GET() {
  return handle(async () => {
    const user = await requireUser(['customer'])
    return ok({ measurements: getMeasurementsFor(user.id) })
  })
}

export function POST(req: Request) {
  return handle(async () => {
    const user = await requireUser(['customer'])
    const parsed = parseMeasurement(await readJson(req))
    const db = getDb()
    const count = db.prepare('SELECT COUNT(*) AS n FROM measurements WHERE user_id = ?').get(user.id) as { n: number }
    if (count.n >= 10) throw new ApiError(400, 'You can save up to 10 measurement profiles.')
    const v = parsed.values
    const res = db
      .prepare(
        `INSERT INTO measurements (user_id, profile_name, gender, chest, waist, hips, shoulder, sleeve, neck, length, inseam, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(user.id, parsed.profile_name, parsed.gender, v.chest, v.waist, v.hips, v.shoulder, v.sleeve, v.neck, v.length, v.inseam, parsed.notes)
    return ok({ id: Number(res.lastInsertRowid) }, 201)
  })
}
