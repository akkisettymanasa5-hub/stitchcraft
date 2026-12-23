import { Star } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import type { Tailor } from '@/lib/domain'
import { SectionHeading } from './section-heading'

export function TailorsSection({ tailors }: { tailors: Tailor[] }) {
  return (
    <section id="tailors" className="mx-auto max-w-7xl scroll-mt-16 px-4 py-20 md:px-8 lg:py-28">
      <SectionHeading
        align="center"
        eyebrow="Master Tailors"
        title="Hands with decades of craft."
        description="Every order is led by a senior tailor who stays with you from the first measurement to the final press."
      />
      <div className="mt-14 grid gap-8 md:grid-cols-3">
        {tailors.map((t) => (
          <article key={t.id} className="group flex flex-col gap-5">
            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-muted">
              <Image
                src={t.image}
                alt={`Portrait of ${t.name}, ${t.specialty}`}
                fill
                sizes="(min-width: 768px) 30vw, 100vw"
                className="object-cover grayscale-[30%] transition-all duration-700 group-hover:scale-105 group-hover:grayscale-0"
              />
              <span className="absolute bottom-3 left-3 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold backdrop-blur">
                {t.experience_years} years
              </span>
            </div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-2xl font-medium">{t.name}</h3>
                <p className="text-sm font-medium text-primary">{t.specialty}</p>
              </div>
              <p className="flex items-center gap-1 text-sm font-semibold">
                <Star className="size-4 fill-brass text-brass" aria-hidden="true" />
                {t.rating ? t.rating.toFixed(1) : 'New'}
                <span className="font-normal text-muted-foreground">({t.review_count})</span>
              </p>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">{t.bio}</p>
            <Link href={`/book?tailor=${t.id}`} className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
              Book with {t.name.split(' ')[0]}
            </Link>
          </article>
        ))}
      </div>
    </section>
  )
}
