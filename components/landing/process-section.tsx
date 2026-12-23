import { CalendarCheck, PackageCheck, Ruler, Scissors } from 'lucide-react'
import Image from 'next/image'
import { SectionHeading } from './section-heading'

const STEPS = [
  { icon: CalendarCheck, title: 'Book a slot', text: 'Pick a service, a master tailor and a live time slot. No double bookings, ever.' },
  { icon: Ruler, title: 'Get measured', text: 'Save measurement profiles once and reuse them for every future order.' },
  { icon: Scissors, title: 'We craft it', text: 'Your garment is drafted, cut and hand-finished. Follow each stage in real time.' },
  { icon: PackageCheck, title: 'Wear it', text: 'Collect from the studio or get it delivered, pressed and ready to wear.' },
]

export function ProcessSection() {
  return (
    <section id="process" className="scroll-mt-16 bg-sidebar text-sidebar-foreground">
      <div className="mx-auto grid max-w-7xl gap-14 px-4 py-20 md:px-8 lg:grid-cols-2 lg:items-center lg:py-28">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl lg:aspect-[4/5]">
          <Image
            src="/images/atelier.png"
            alt="Inside the STITCHCRAFT atelier with fabric bolts and cutting tables"
            fill
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col gap-10">
          <SectionHeading
            light
            eyebrow="How it works"
            title={
              <>
                Four steps from booking to <em className="text-brass">the perfect fit.</em>
              </>
            }
          />
          <ol className="flex flex-col">
            {STEPS.map((step, i) => (
              <li key={step.title} className="group flex gap-5 border-t border-sidebar-border py-6 last:border-b">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-brass/50 text-brass transition-colors group-hover:bg-brass group-hover:text-brass-foreground">
                  <step.icon className="size-5" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="flex items-baseline gap-3 text-2xl font-medium">
                    <span className="font-mono text-xs text-brass">Step {i + 1}</span>
                    {step.title}
                  </h3>
                  <p className="leading-relaxed text-sidebar-foreground/70">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
