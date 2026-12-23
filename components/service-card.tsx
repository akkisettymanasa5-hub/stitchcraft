import { ArrowUpRight, Clock } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { formatINR, type Service } from '@/lib/domain'

export function ServiceCard({ service, priority = false }: { service: Service; priority?: boolean }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-500 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10">
      <div className="relative aspect-[4/5] overflow-hidden bg-muted">
        <Image
          src={service.image || '/images/atelier.png'}
          alt={`${service.name} crafted at STITCHCRAFT`}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-foreground backdrop-blur">
          {service.category}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="text-xl font-semibold text-balance">{service.name}</h3>
        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{service.description}</p>
        <div className="mt-auto flex items-end justify-between gap-2 border-t border-dashed border-border pt-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Starting at</p>
            <p className="font-serif text-2xl font-semibold text-primary">{formatINR(service.base_price)}</p>
          </div>
          <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <Clock className="size-3.5" aria-hidden="true" />
            {service.delivery_days} {service.delivery_days === 1 ? 'day' : 'days'}
          </p>
        </div>
        <Link
          href={`/book?service=${service.id}`}
          className="flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Book Now
          <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
          <span className="sr-only">{service.name}</span>
        </Link>
      </div>
    </article>
  )
}
