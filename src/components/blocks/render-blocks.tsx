import { getTranslations } from 'next-intl/server'
import { Fragment } from 'react'

import { CaseStudies } from '@/components/home/case-studies'
import { ClientLogos } from '@/components/home/client-logos'
import { CoverageMap } from '@/components/home/coverage-map'
import { PortalTour } from '@/components/dprs/portal-tour'
import { DprsSpotlight } from '@/components/home/dprs-spotlight'
import { FinalCta } from '@/components/home/final-cta'
import { HealthCheck } from '@/components/home/health-check'
import { Hero } from '@/components/home/hero'
import { Insights } from '@/components/home/insights'
import { LatestVideos } from '@/components/home/latest-videos'
import { Intents } from '@/components/home/intents'
import { Partners } from '@/components/home/partners'
import { PlansTeaser } from '@/components/home/plans-teaser'
import { Results } from '@/components/home/results'
import { ServicesBento } from '@/components/home/services-bento'
import { Testimonials } from '@/components/home/testimonials'
import { ButtonLink } from '@/components/ui/button'
import { getFaqs } from '@/lib/cms'
import { getSettings } from '@/lib/settings'
import type { Page } from '@/payload-types'

import { ContactSection } from './contact'
import { ContactFormSection } from './contact-form'
import { ContentSection } from './content'
import { FaqSection } from './faq'
import { FeaturesSection } from './features'
import { JobsSection } from './jobs'
import { PageHero } from './page-hero'
import { TeamSection } from './team'
import { WhatsAppButton } from './whatsapp-button'

export type LayoutBlock = Page['layout'][number]

/** Renders a page's blocks in order with the matching section component. */
export async function RenderBlocks({ blocks, locale }: { blocks: LayoutBlock[]; locale: string }) {
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const settings = await getSettings(locale)

  return (
    <>
      {blocks.map((block, i) => {
        const key = block.id ?? `${block.blockType}-${i}`
        switch (block.blockType) {
          case 'hero':
            return <Hero key={key} locale={locale} block={block} />
          case 'pageHero':
            return (
              <PageHero
                key={key}
                eyebrow={block.eyebrow}
                lead={block.lead}
                accent={block.accent}
                lede={block.lede}
                actions={
                  block.showWhatsApp !== false || block.secondary?.label ? (
                    <>
                      {block.showWhatsApp !== false ? (
                        <WhatsAppButton
                          href={settings.wa(tc('whatsapp.defaultMessage'))}
                          label={tc('cta.whatsapp')}
                        />
                      ) : null}
                      {block.secondary?.label && block.secondary.href ? (
                        <ButtonLink href={block.secondary.href} variant="outline" size="lg">
                          {block.secondary.label}
                        </ButtonLink>
                      ) : null}
                    </>
                  ) : null
                }
              />
            )
          case 'clientLogos':
            return <ClientLogos key={key} locale={locale} block={block} />
          case 'intents':
            return <Intents key={key} locale={locale} block={block} />
          case 'services':
            return <ServicesBento key={key} locale={locale} block={block} />
          case 'stats':
            return <Results key={key} locale={locale} block={block} />
          case 'caseStudies':
            return <CaseStudies key={key} locale={locale} block={block} />
          case 'industries':
            return null // retired: industries are case-study badges now (block kept for old data)
          case 'plans':
            return <PlansTeaser key={key} locale={locale} block={block} />
          case 'healthCheck':
            return <HealthCheck key={key} locale={locale} block={block} />
          case 'dprs':
            return <DprsSpotlight key={key} locale={locale} block={block} />
          case 'features':
            return <FeaturesSection key={key} locale={locale} block={block} />
          case 'tour':
            return <PortalTour key={key} locale={locale} block={block} />
          case 'testimonials':
            return <Testimonials key={key} locale={locale} block={block} />
          case 'partners':
            return <Partners key={key} locale={locale} block={block} />
          case 'coverage':
            return <CoverageMap key={key} locale={locale} block={block} />
          case 'insights':
            return <Insights key={key} locale={locale} block={block} />
          case 'videos':
            return <LatestVideos key={key} locale={locale} block={block} />
          case 'cta':
            return <FinalCta key={key} locale={locale} block={block} />
          case 'content':
            return <ContentSection key={key} locale={locale} block={block} />
          case 'faq':
            return <FaqBlockSection key={key} locale={locale} block={block} />
          case 'team':
            return <TeamSection key={key} locale={locale} block={block} />
          case 'jobs':
            return <JobsSection key={key} locale={locale} block={block} />
          case 'contact':
            return <ContactSection key={key} locale={locale} block={block} />
          case 'contactForm':
            return <ContactFormSection key={key} locale={locale} block={block} />
          default:
            return <Fragment key={key} />
        }
      })}
    </>
  )
}

async function FaqBlockSection({
  locale,
  block,
}: {
  locale: string
  block: Extract<LayoutBlock, { blockType: 'faq' }>
}) {
  const faqs = await getFaqs(locale, block.topic ?? 'general')
  return <FaqSection locale={locale} faqs={faqs} block={block} />
}

/** Homepage layout used until a "home" page exists in the CMS (e.g. a fresh database). */
export const defaultHomeLayout = [
  'hero',
  'clientLogos',
  'services',
  'dprs',
  'caseStudies',
  'plans',
  'healthCheck',
  'testimonials',
  'partners',
  'coverage',
  'insights',
  'videos',
  'cta',
].map((blockType) => ({ blockType })) as LayoutBlock[]
