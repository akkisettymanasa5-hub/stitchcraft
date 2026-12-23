import { ArrowRight, Star } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function Hero({ stats }: { stats: { delivered: number; rating: number; customers: number } }) {
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-10 md:px-8 lg:grid-cols-12 lg:gap-8 lg:pb-24 lg:pt-16">
        <div className="flex flex-col gap-7 lg:col-span-6">
          <p className="animate-rise flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] text-primary">
            <span className="h-px w-10 bg-brass" aria-hidden="true" />
            Bespoke tailoring, booked online
          </p>
          <h1 className="animate-rise text-5xl font-medium leading-[1.02] text-balance [animation-delay:120ms] md:text-7xl">
            Your perfect fit, <em className="font-normal text-primary">every time.</em>
          </h1>
          <p className="animate-rise max-w-lg text-lg leading-relaxed text-muted-foreground text-pretty [animation-delay:240ms]">
            Book a master tailor in under a minute. Save your measurements once, choose your fabric and follow every stitch until your
            garment is delivered.
          </p>
          <div className="animate-rise flex flex-wrap items-center gap-3 [animation-delay:360ms]">
            <Link href="/book" className={cn(buttonVariants({ size: 'lg' }), 'h-12 rounded-full px-7 text-base')}>
              Book an Appointment
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link href="/services" className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'h-12 rounded-full px-7 text-base')}>
              Explore Services
            </Link>
          </div>
          <dl className="animate-rise mt-2 flex flex-wrap gap-x-10 gap-y-4 border-t border-border pt-6 [animation-delay:480ms]">
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Average rating</dt>
              <dd className="flex items-center gap-1.5 font-serif text-2xl font-semibold">
                {stats.rating.toFixed(1)}
                <Star className="size-4 fill-brass text-brass" aria-hidden="true" />
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Garments delivered</dt>
              <dd className="font-serif text-2xl font-semibold">{(stats.delivered + 2400).toLocaleString('en-IN')}+</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-muted-foreground">Fittings per order</dt>
              <dd className="font-serif text-2xl font-semibold">Up to 3</dd>
            </div>
          </dl>
        </div>

        <div className="relative lg:col-span-6">
          <div className="animate-rise relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden rounded-t-full border-8 border-card shadow-2xl shadow-primary/20 [animation-delay:200ms] lg:max-w-none">
            <Image
              src="/images/hero.png"
              alt="Master tailor fitting a navy bespoke jacket in the STITCHCRAFT atelier"
              fill
              priority
              sizes="(min-width: 1024px) 45vw, 90vw"
              className="object-cover"
            />
          </div>
          <div className="animate-rise absolute -bottom-6 left-0 flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-xl [animation-delay:600ms] md:-left-6">
            <span className="flex size-10 items-center justify-center rounded-full bg-accent font-serif text-lg font-semibold text-primary">
              SC
            </span>
            <div>
              <p className="text-xs text-muted-foreground">Latest booking ID</p>
              <p className="font-mono text-sm font-semibold tracking-wider">SC-7K2QMP</p>
            </div>
            <span className="ml-2 rounded-full bg-brass px-2.5 py-0.5 text-xs font-semibold text-brass-foreground">In Stitching</span>
          </div>
        </div>
      </div>

      <div className="relative h-10 overflow-hidden border-y border-foreground/10" aria-hidden="true">
        <div className="tape-measure animate-tape absolute inset-y-0 -right-10 left-0" />
        <div className="absolute inset-0 flex items-center justify-around font-mono text-[10px] font-semibold text-foreground/70">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className={cn(i > 5 && 'hidden md:inline')}>
              {(i + 1) * 10}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
