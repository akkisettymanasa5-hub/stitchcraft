import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { ServiceCard } from '@/components/service-card'
import type { Service } from '@/lib/domain'
import { SectionHeading } from './section-heading'

export function ServicesSection({ services }: { services: Service[] }) {
  return (
    <section id="services" className="mx-auto max-w-7xl px-4 py-20 md:px-8 lg:py-28">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <SectionHeading
          eyebrow="The Atelier Menu"
          title={
            <>
              Garments cut for <em className="text-primary">one</em> body only.
            </>
          }
          description="From a crisp dress shirt to a couture bridal lehenga, every piece is drafted from your own pattern."
        />
        <Link href="/services" className="group flex shrink-0 items-center gap-2 text-sm font-semibold text-primary">
          View all services
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </div>
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {services.slice(0, 4).map((s) => (
          <ServiceCard key={s.id} service={s} />
        ))}
      </div>
    </section>
  )
}
