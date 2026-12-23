import type { Metadata } from 'next'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { StatusBadge } from '@/components/status-badge'
import { StatusTimeline } from '@/components/status-timeline'
import { TrackForm } from '@/components/track-form'
import { getDb } from '@/lib/db'
import { type BookingStatus, formatDate } from '@/lib/domain'

export const metadata: Metadata = { title: 'Track your order | STITCHCRAFT' }

function lookup(code: string) {
  if (!/^SC-[A-Z0-9]{6}$/.test(code)) return null
  const db = getDb()
  const booking = db
    .prepare(
      `SELECT b.id, b.booking_code, b.status, b.appointment_date, b.estimated_delivery, s.name AS service_name
       FROM bookings b JOIN services s ON s.id = b.service_id WHERE b.booking_code = ?`,
    )
    .get(code) as { id: number; booking_code: string; status: BookingStatus; appointment_date: string; estimated_delivery: string; service_name: string } | undefined
  if (!booking) return null
  const history = db.prepare('SELECT status, created_at FROM booking_status_history WHERE booking_id = ? ORDER BY created_at, id').all(booking.id) as {
    status: string
    created_at: string
  }[]
  return { booking, history }
}

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const code = ((await searchParams).code ?? '').trim().toUpperCase()
  const result = code ? lookup(code) : null
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex min-h-[70vh] max-w-4xl flex-col gap-10 px-4 py-14 md:px-8 lg:py-20">
        <div className="flex flex-col gap-4">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Order tracking</p>
          <h1 className="text-4xl font-medium text-balance md:text-5xl">Where is my garment?</h1>
          <p className="text-muted-foreground">Enter the booking ID from your confirmation, for example SC-7K2QMP.</p>
          <div className="max-w-md">
            <TrackForm initial={code} />
          </div>
        </div>
        {code && !result && (
          <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            No booking found with ID {code}. Please check the code and try again.
          </p>
        )}
        {result && (
          <section className="flex flex-col gap-8 rounded-3xl border border-border bg-card p-6 md:p-10" aria-live="polite">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-mono text-sm tracking-wider text-muted-foreground">{result.booking.booking_code}</p>
                <h2 className="text-3xl font-medium">{result.booking.service_name}</h2>
              </div>
              <StatusBadge status={result.booking.status} className="text-sm" />
            </div>
            <StatusTimeline status={result.booking.status} history={result.history} />
            <dl className="grid gap-4 border-t border-dashed border-border pt-6 sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">Appointment</dt>
                <dd className="font-semibold">{formatDate(result.booking.appointment_date)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">Estimated delivery</dt>
                <dd className="font-semibold">{formatDate(result.booking.estimated_delivery)}</dd>
              </div>
            </dl>
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  )
}
