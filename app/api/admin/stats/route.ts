import { handle, ok, requireUser } from '@/lib/api'
import { adminStats } from '@/lib/queries'

export function GET() {
  return handle(async () => {
    await requireUser(['admin'])
    return ok(adminStats())
  })
}
