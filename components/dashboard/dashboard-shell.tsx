import { BrandLogo } from '@/components/brand-logo'
import { LogoutButton } from '@/components/logout-button'
import type { SessionUser } from '@/lib/domain'
import { DashboardNav } from './dashboard-nav'
import { NotificationsBell } from './notifications-bell'

const NAV = {
  customer: [
    { href: '/dashboard', label: 'My Bookings', icon: 'calendar' },
    { href: '/dashboard/measurements', label: 'Measurements', icon: 'ruler' },
    { href: '/book', label: 'New Booking', icon: 'plus' },
  ],
  tailor: [{ href: '/tailor', label: 'Work Queue', icon: 'scissors' }],
  admin: [
    { href: '/admin', label: 'Overview', icon: 'chart' },
    { href: '/admin/bookings', label: 'Bookings', icon: 'calendar' },
    { href: '/admin/services', label: 'Services', icon: 'scissors' },
    { href: '/admin/users', label: 'Users', icon: 'users' },
  ],
} as const

export function DashboardShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      <aside className="flex flex-col gap-6 bg-sidebar p-4 text-sidebar-foreground lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:p-6">
        <div className="flex items-center justify-between">
          <BrandLogo light />
          <div className="flex items-center gap-1 lg:hidden">
            <NotificationsBell light />
            <LogoutButton compact />
          </div>
        </div>
        <DashboardNav items={[...NAV[user.role]]} />
        <div className="mt-auto hidden flex-col gap-4 border-t border-sidebar-border pt-6 lg:flex">
          <div>
            <p className="text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-sidebar-foreground/60">{user.email}</p>
            <p className="mt-2 inline-flex rounded-full bg-brass px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-brass-foreground">
              {user.role}
            </p>
          </div>
          <LogoutButton light />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="hidden items-center justify-end gap-3 border-b border-border px-8 py-4 lg:flex">
          <NotificationsBell />
        </header>
        <main className="flex-1 px-4 py-8 md:px-8">{children}</main>
      </div>
    </div>
  )
}
