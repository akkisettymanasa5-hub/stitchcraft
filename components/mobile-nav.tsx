'use client'

import { Menu, X } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { buttonVariants } from './ui/button'
import { cn } from '@/lib/utils'

export function MobileNav({
  links,
  account,
}: {
  links: { href: string; label: string }[]
  account: { name: string; href: string } | null
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        className="flex size-10 items-center justify-center rounded-full border border-border"
      >
        {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
        <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
      </button>
      {open && (
        <div id="mobile-menu" className="absolute inset-x-0 top-16 border-b border-border bg-background px-4 pb-6 pt-2 shadow-lg animate-rise">
          <nav aria-label="Mobile" className="flex flex-col">
            {links.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="border-b border-border/60 py-3 font-medium">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2">
            <Link href={account ? account.href : '/login'} onClick={() => setOpen(false)} className={cn(buttonVariants({ variant: 'outline' }), 'rounded-full')}>
              {account ? 'My Account' : 'Sign in'}
            </Link>
            <Link href="/book" onClick={() => setOpen(false)} className={cn(buttonVariants(), 'rounded-full')}>
              Book Appointment
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
