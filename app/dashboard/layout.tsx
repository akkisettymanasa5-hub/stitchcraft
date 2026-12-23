import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { requirePageUser } from '@/lib/auth'

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser(['customer'], '/dashboard')
  return <DashboardShell user={user}>{children}</DashboardShell>
}
