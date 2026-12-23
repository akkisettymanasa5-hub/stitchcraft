import { Star } from 'lucide-react'
import { SectionHeading } from './section-heading'

type Review = { rating: number; comment: string; customer_name: string; service_name: string; tailor_name: string }

export function Testimonials({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) return null
  return (
    <section className="border-y border-border bg-secondary/60">
      <div className="mx-auto max-w-7xl px-4 py-20 md:px-8 lg:py-24">
        <SectionHeading eyebrow="Verified reviews" title="Fitted, finished, adored." />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {reviews.slice(0, 3).map((r, i) => (
            <figure key={i} className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-7">
              <div className="flex gap-0.5" aria-label={`${r.rating} out of 5 stars`}>
                {Array.from({ length: 5 }, (_, s) => (
                  <Star key={s} className={s < r.rating ? 'size-4 fill-brass text-brass' : 'size-4 text-border'} aria-hidden="true" />
                ))}
              </div>
              <blockquote className="font-serif text-xl leading-snug text-pretty">{`"${r.comment}"`}</blockquote>
              <figcaption className="mt-auto border-t border-dashed border-border pt-4 text-sm">
                <p className="font-semibold">{r.customer_name}</p>
                <p className="text-muted-foreground">
                  {r.service_name} with {r.tailor_name}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
