import { handle, ok } from '@/lib/api'
import { destroySession } from '@/lib/auth'

export function POST() {
  return handle(async () => {
    await destroySession()
    return ok({ success: true })
  })
}
