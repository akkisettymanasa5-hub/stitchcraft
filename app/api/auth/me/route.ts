import { handle, ok } from '@/lib/api'
import { getCurrentUser } from '@/lib/auth'

export function GET() {
  return handle(async () => ok({ user: await getCurrentUser() }))
}
