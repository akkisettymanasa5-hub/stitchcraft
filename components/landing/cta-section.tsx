import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { TrackForm } from '@/components/track-form'

export function CtaSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 md:px-8 lg:py-28">
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="flex flex-col justify-between gap-8 rounded-3xl bg-primary p-8 text-primary-foreground md:p-12 lg:col-span-3">
          <h2 className="text-4xl font-medium leading-tight text-balance md:text-5xl">
            Your next favourite garment starts with <em className="text-brass">one appointment.</em>
          </h2>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Link href="/book" className={cn(buttonVariants({ size: 'lg' }), 'h-12 rounded-full bg-brass px-7 text-base text-brass-foreground hover:bg-brass/90')}>
              Book Appointment
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <p className="text-sm text-primary-foreground/75">Free first consultation. Cancel anytime before your fitting.</p>
          </div>
        </div>
        <div className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-8 md:p-10 lg:col-span-2">
          <h2 className="text-3xl font-medium">Track your order</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">Enter your booking ID to see exactly where your garment is in the workroom.</p>
          <TrackForm />
        </div>
      </div>
    </section>
  )
}
