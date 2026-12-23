'use client'

import { CalendarClock, CheckCircle2, Clock, Plus, Wallet } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import useSWR from 'swr'
import { PaymentBadge, StatusBadge } from '@/components/status-badge'
import { buttonVariants } from '@/components/ui/button'
import { fetcher } from '@/lib/client-api'
import { type Booking, formatDate, formatINR, formatSlot } from '@/lib/domain'
import { cn } from '@/lib/utils'
import { BookingDialog } from './booking-dialog'
import { StatCard } from './stat-card'

const FILTERS = [
  { key: 'upcoming', label: 'Active' },
  { key: 'past', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'all', label: 'All' },
] as const

export function CustomerBookings({ name, initial }: { name: string; initial: Booking[] }) {
  const { data, mutate } = useSWR<{ bookings: Booking[] }>('/api/bookings', fetcher, { fallbackData: { bookings: initial } })
  const bookings = data?.bookings ?? []
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['key']>('upcoming')
  const [selected, setSelected] = useState<string | null>(null)

  const active = bookings.filter((b) => !['delivered', 'cancelled'].includes(b.status))
  const delivered = bookings.filter((b) => b.status === 'delivered')
  const spent = bookings.filter((b) => b.payment_status === 'paid').reduce((sum, b) => sum + b.total_amount, 0)
  const next = [...active].sort((a, b) => (a.appointment_date + a.time_slot).localeCompare(b.appointment_date + b.time_slot))[0]

  const visible = bookings.filter((b) =>
    filter === 'all' ? true : filter === 'upcoming' ? !['delivered', 'cancelled'].includes(b.status) : filter === 'past' ? b.status === 'delivered' : b.status === 'cancelled',
  )

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Welcome back,</p>
          <h1 className="text-4xl font-medium">{name}</h1>
        </div>
        <Link href="/book" className={cn(buttonVariants(), 'rounded-full px-5')}>
          <Plus className="size-4" aria-hidden="true" /> New booking
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active orders" value={active.length} icon={Clock} accent />
        <StatCard label="Delivered" value={delivered.length} icon={CheckCircle2} />
        <StatCard label="Total bookings" value={bookings.length} icon={CalendarClock} />
        <StatCard label="Total paid" value={formatINR(spent)} icon={Wallet} />
      </div>

      {next && (
        <button
          type="button"
          onClick={() => setSelected(next.booking_code)}
          className="flex flex-col gap-4 rounded-3xl bg-sidebar p-6 text-left text-sidebar-foreground transition-transform hover:-translate-y-0.5 sm:flex-row sm:items-center"
        >
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brass">Next up</p>
            <p className="mt-1 font-serif text-2xl">
              {next.service_name} with {next.tailor_name}
            </p>
            <p className="text-sm text-sidebar-foreground/70">
              {formatDate(next.appointment_date)} at {formatSlot(next.time_slot)} · {next.service_mode === 'home_visit' ? 'Home visit' : 'Studio'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm tracking-wider text-sidebar-foreground/70">{next.booking_code}</span>
            <StatusBadge status={next.status} />
          </div>
        </button>
      )}

      <section className="flex flex-col gap-4" aria-labelledby="bookings-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="bookings-heading" className="text-2xl font-medium">
            My bookings
          </h2>
          <div className="flex gap-1 rounded-full border border-border bg-card p-1" role="tablist" aria-label="Filter bookings">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                role="tab"
                aria-selected={filter === f.key}
                onClick={() => setFilter(f.key)}
                className={cn('rounded-full px-3 py-1.5 text-sm font-medium', filter === f.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border p-12 text-center">
            <p className="text-muted-foreground">No bookings here yet.</p>
            <Link href="/book" className={cn(buttonVariants({ variant: 'outline' }), 'rounded-full')}>
              Book your first fitting
            </Link>
          </div>
        ) : (
          <ul className="grid gap-3">
            {visible.map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => setSelected(b.booking_code)}
                  className="flex w-full flex-col gap-4 rounded-2xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/40 sm:flex-row sm:items-center"
                >
                  <span className="relative size-16 shrink-0 overflow-hidden rounded-xl">
                    <Image src={b.service_image} alt="" fill sizes="64px" className="object-cover" />
                  </span>
                  <span className="flex flex-1 flex-col gap-0.5">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{b.service_name}</span>
                      <span className="font-mono text-xs tracking-wider text-muted-foreground">{b.booking_code}</span>
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {b.tailor_name} · {formatDate(b.appointment_date)}, {formatSlot(b.time_slot)}
                    </span>
                    <span className="text-xs text-muted-foreground">Est. delivery {formatDate(b.estimated_delivery)}</span>
                  </span>
                  <span className="flex items-center gap-3 sm:flex-col sm:items-end">
                    <span className="font-serif text-xl font-semibold">{formatINR(b.total_amount)}</span>
                    <span className="flex gap-2">
                      <PaymentBadge status={b.payment_status} />
                      <StatusBadge status={b.status} />
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <BookingDialog code={selected} onClose={() => setSelected(null)} onChanged={() => mutate()} />
    </div>
  )
}
