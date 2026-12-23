import { CtaSection } from '@/components/landing/cta-section'
import { Hero } from '@/components/landing/hero'
import { ProcessSection } from '@/components/landing/process-section'
import { ServicesSection } from '@/components/landing/services-section'
import { TailorsSection } from '@/components/landing/tailors-section'
import { Testimonials } from '@/components/landing/testimonials'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { listReviews, listServices, listTailors, publicStats } from '@/lib/queries'

export const dynamic = 'force-dynamic'

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero stats={publicStats()} />
        <ServicesSection services={listServices()} />
        <ProcessSection />
        <TailorsSection tailors={listTailors()} />
        <Testimonials reviews={listReviews(3)} />
        <CtaSection />
      </main>
      <SiteFooter />
    </>
  )
}
