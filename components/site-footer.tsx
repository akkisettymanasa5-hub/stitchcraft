import Link from 'next/link'
import { BrandLogo } from './brand-logo'

export function SiteFooter() {
  return (
    <footer className="bg-sidebar text-sidebar-foreground">
      <div className="tape-measure h-3 w-full" aria-hidden="true" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-4 md:px-8">
        <div className="flex flex-col gap-4 md:col-span-2">
          <BrandLogo light />
          <p className="max-w-sm text-sm leading-relaxed text-sidebar-foreground/70">
            Your perfect fit, every time. Book master tailors, save your measurements once and follow every stitch of your order.
          </p>
        </div>
        <div className="flex flex-col gap-3 text-sm">
          <p className="font-semibold uppercase tracking-widest text-brass">Studio</p>
          <Link href="/services" className="text-sidebar-foreground/75 hover:text-sidebar-foreground">Services &amp; Pricing</Link>
          <Link href="/book" className="text-sidebar-foreground/75 hover:text-sidebar-foreground">Book Appointment</Link>
          <Link href="/track" className="text-sidebar-foreground/75 hover:text-sidebar-foreground">Track an Order</Link>
        </div>
        <div className="flex flex-col gap-3 text-sm">
          <p className="font-semibold uppercase tracking-widest text-brass">Visit</p>
          <p className="text-sidebar-foreground/75">14 Linking Road, Bandra West, Mumbai 400050</p>
          <p className="text-sidebar-foreground/75">Mon - Sat, 10 AM - 7 PM</p>
          <a href="tel:+919800000001" className="text-sidebar-foreground/75 hover:text-sidebar-foreground">+91 98000 00001</a>
        </div>
      </div>
      <div className="border-t border-sidebar-border">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-sidebar-foreground/60 md:px-8">
          {'© '}{new Date().getFullYear()} STITCHCRAFT Atelier. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
