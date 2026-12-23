import { ApiError, handle, int, ok } from '@/lib/api'
import { takenSlots } from '@/lib/queries'

export function GET(req: Request) {
  return handle(async () => {
    const params = new URL(req.url).searchParams
    const tailorId = int(params.get('tailorId'), { min: 1, field: 'Tailor' })
    const date = params.get('date') ?? ''
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ApiError(400, 'Invalid date.')
    return ok({ taken: takenSlots(tailorId, date) })
  })
}
