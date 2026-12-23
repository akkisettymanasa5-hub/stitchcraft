import type { Metadata } from 'next'
import { CustomerBookings } from '@/components/dashboard/customer-bookings'
import { requirePageUser } from '@/lib/auth'
import { listBookingsFor } from '@/lib/queries'

export const metadata: Metadata = { title: 'My bookings | STITCHCRAFT' }

export default async function DashboardPage() {
  const user = await requirePageUser(['customer'], '/dashboard')
  return <CustomerBookings name={user.name.split(' ')[0]} initial={listBookingsFor(user)} />
}
