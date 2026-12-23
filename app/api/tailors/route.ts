import { handle, ok } from '@/lib/api'
import { listTailors } from '@/lib/queries'

export function GET() {
  return handle(async () => ok({ tailors: listTailors() }))
}
