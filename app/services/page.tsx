import type { Metadata } from 'next'
import { SectionHeading } from '@/components/landing/section-heading'
import { ServiceCard } from '@/components/service-card'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { listServices } from '@/lib/queries'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Services & Pricing | STITCHCRAFT' }

export default function ServicesPage() {
  const services = listServices()
  const categories = [...new Set(services.map((s) => s.category))]
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-14 md:px-8 lg:py-20">
        <SectionHeading
          eyebrow="Services & Pricing"
          title={
            <>
              Every garment, <em className="text-primary">made to measure.</em>
            </>
          }
          description="Transparent starting prices. Express delivery, home visits and studio fabric are added at booking."
        />
        <div className="mt-14 flex flex-col gap-16">
          {categories.map((cat) => (
            <section key={cat} aria-labelledby={`cat-${cat}`} className="flex flex-col gap-6">
              <h2 id={`cat-${cat}`} className="flex items-center gap-4 text-2xl font-medium">
                {cat}
                <span className="h-px flex-1 bg-border" aria-hidden="true" />
              </h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {services
                  .filter((s) => s.category === cat)
                  .map((s) => (
                    <ServiceCard key={s.id} service={s} />
                  ))}
              </div>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
