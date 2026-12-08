import { setRequestLocale } from 'next-intl/server'

import { CaseStudies } from '@/components/home/case-studies'
import { ClientLogos } from '@/components/home/client-logos'
import { CoverageMap } from '@/components/home/coverage-map'
import { FinalCta } from '@/components/home/final-cta'
import { HealthCheck } from '@/components/home/health-check'
import { Hero } from '@/components/home/hero'
import { Industries } from '@/components/home/industries'
import { Insights } from '@/components/home/insights'
import { Intents } from '@/components/home/intents'
import { Partners } from '@/components/home/partners'
import { PlansTeaser } from '@/components/home/plans-teaser'
import { Results } from '@/components/home/results'
import { ServicesBento } from '@/components/home/services-bento'
import { Testimonials } from '@/components/home/testimonials'

/**
 * Homepage — NEW_WEBSITE_PLAN.md §6. The announcement bar (1), navigation and footer (16)
 * live in the locale layout so every page shares them.
 */
export default async function HomePage(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params
  setRequestLocale(locale)

  return (
    <>
      <Hero locale={locale} />
      <ClientLogos locale={locale} />
      <Intents locale={locale} />
      <ServicesBento locale={locale} />
      <Results locale={locale} />
      <CaseStudies locale={locale} />
      <Industries locale={locale} />
      <PlansTeaser locale={locale} />
      <HealthCheck locale={locale} />
      <Testimonials locale={locale} />
      <Partners locale={locale} />
      <CoverageMap locale={locale} />
      <Insights locale={locale} />
      <FinalCta locale={locale} />
    </>
  )
}
