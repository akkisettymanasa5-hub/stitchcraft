import type { Metadata } from 'next'
import { BookingWizard } from '@/components/booking/booking-wizard'
import { SiteHeader } from '@/components/site-header'
import { requirePageUser } from '@/lib/auth'
import { getMeasurementsFor, listServices, listTailors } from '@/lib/queries'

export const metadata: Metadata = { title: 'Book an appointment | STITCHCRAFT' }

export default async function BookPage({ searchParams }: { searchParams: Promise<{ service?: string; tailor?: string }> }) {
  const sp = await searchParams
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => typeof v === 'string') as [string, string][]).toString()
  const user = await requirePageUser(['customer'], `/book${qs ? `?${qs}` : ''}`)
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10 md:px-8 lg:py-14">
        <BookingWizard
          services={listServices()}
          tailors={listTailors()}
          measurements={getMeasurementsFor(user.id)}
          initialServiceId={Number(sp.service) || null}
          initialTailorId={Number(sp.tailor) || null}
        />
      </main>
    </>
  )
}
