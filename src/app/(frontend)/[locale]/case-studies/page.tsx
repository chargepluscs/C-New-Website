import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { CaseStudyCard } from '@/components/cards/case-study-card'
import { FilterableGrid } from '@/components/filter/filterable-grid'
import { FinalCta } from '@/components/home/final-cta'
import { Section } from '@/components/ui/section'
import { getCaseStudies, getIndustries, getServices, rel, rels } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'
import { routes } from '@/lib/routes'
import type { Industry, Service } from '@/payload-types'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'CaseStudiesPage' })
  return pageMetadata({ locale, path: routes.caseStudies, title: t('title'), description: t('lede') })
}

export default async function CaseStudiesPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'CaseStudiesPage' })
  const tcs = await getTranslations({ locale, namespace: 'CaseStudies' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const [studies, services, industries] = await Promise.all([
    getCaseStudies(locale),
    getServices(locale),
    getIndustries(locale),
  ])
  // Only offer filter values that match at least one story.
  const usedServices = new Set(studies.flatMap((c) => rels<Service>(c.services).map((s) => s.slug)))
  const usedIndustries = new Set(studies.map((c) => rel<Industry>(c.industry)?.slug).filter(Boolean))

  return (
    <>
      <PageHero
        crumbs={[{ label: tc('home'), href: '/' }, { label: t('title') }]}
        crumbsLabel={tc('breadcrumbs')}
        eyebrow={t('eyebrow')}
        lead={t('lead')}
        accent={t('accent')}
        lede={t('lede')}
      />
      <Section tone="light">
        <h2 className="sr-only">{t('listTitle')}</h2>
        <FilterableGrid
          gridClassName="grid gap-5 md:grid-cols-2 lg:grid-cols-3"
          labels={{
            results: tc.raw('filters.results') as string,
            empty: tc('filters.empty'),
            reset: tc('filters.reset'),
            filtersLabel: tc('filters.label'),
          }}
          filters={[
            {
              name: 'service',
              label: t('filterService'),
              allLabel: t('allServices'),
              options: services
                .filter((s) => usedServices.has(s.slug))
                .map((s) => ({ value: s.slug, label: s.title })),
            },
            {
              name: 'industry',
              label: t('filterIndustry'),
              allLabel: t('allIndustries'),
              options: industries
                .filter((i) => usedIndustries.has(i.slug))
                .map((i) => ({ value: i.slug, label: i.title })),
            },
          ]}
          items={studies.map((c) => ({
            key: String(c.id),
            tags: {
              service: rels<Service>(c.services).map((s) => s.slug),
              industry: [rel<Industry>(c.industry)?.slug ?? ''],
            },
          }))}
        >
          {studies.map((c) => (
            <CaseStudyCard key={c.id} study={c} readLabel={tcs('read')} />
          ))}
        </FilterableGrid>
      </Section>
      <FinalCta locale={locale} />
    </>
  )
}
