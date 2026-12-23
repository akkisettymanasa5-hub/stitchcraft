import Link from 'next/link'
import { getCurrentUser, homeFor } from '@/lib/auth'
import { BrandLogo } from './brand-logo'
import { MobileNav } from './mobile-nav'
import { buttonVariants } from './ui/button'
import { cn } from '@/lib/utils'

export const NAV_LINKS = [
  { href: '/services', label: 'Services' },
  { href: '/#tailors', label: 'Master Tailors' },
  { href: '/#process', label: 'How it Works' },
  { href: '/track', label: 'Track Order' },
]

export async function SiteHeader() {
  const user = await getCurrentUser()
  const account = user ? { name: user.name, href: homeFor(user.role) } : null
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 md:px-8">
        <BrandLogo />
        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {account ? (
            <Link href={account.href} className={cn(buttonVariants({ variant: 'outline' }), 'rounded-full')}>
              My Account
            </Link>
          ) : (
            <Link href="/login" className={cn(buttonVariants({ variant: 'ghost' }), 'rounded-full')}>
              Sign in
            </Link>
          )}
          <Link href="/book" className={cn(buttonVariants(), 'rounded-full px-5')}>
            Book Appointment
          </Link>
        </div>
        <MobileNav links={NAV_LINKS} account={account} />
      </div>
    </header>
  )
}
