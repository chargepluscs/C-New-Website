import { getTranslations } from 'next-intl/server'

import { headerCopy } from '@/components/blocks/header-copy'
import { CaseStudyCard } from '@/components/cards/case-study-card'
import { ButtonLink } from '@/components/ui/button'
import { Carousel } from '@/components/ui/carousel'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { getCaseStudies, rels } from '@/lib/cms'
import { routes } from '@/lib/routes'
import type { CaseStudiesBlock, CaseStudy } from '@/payload-types'

export async function CaseStudies({
  locale,
  block,
  studies,
  showAllLink = true,
  id = 'case-studies',
}: {
  locale: string
  block?: Partial<CaseStudiesBlock>
  /** Explicit list (e.g. related stories); defaults to the block's picks, then featured. */
  studies?: CaseStudy[]
  showAllLink?: boolean
  id?: string
}) {
  const t = await getTranslations({ locale, namespace: 'CaseStudies' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  let items = studies ?? rels<CaseStudy>(block?.items)
  if (!studies && !items.length) {
    const all = await getCaseStudies(locale)
    const featured = all.filter((c) => c.featured)
    items = featured.length ? featured : all.slice(0, 5)
  }
  if (!items.length) return null
  const h = headerCopy(block, t)

  return (
    <Section id={id} tone="light">
      <SectionHeader
        eyebrow={h.eyebrow}
        lead={h.lead}
        accent={h.accent}
        lede={h.lede}
        action={
          showAllLink ? (
            <ButtonLink href={routes.caseStudies} variant="outline-dark">
              {t('cta')}
            </ButtonLink>
          ) : null
        }
        className="mb-4 sm:mb-6"
      />
      <Carousel label={h.eyebrow || h.lead} prevLabel={tc('previous')} nextLabel={tc('next')}>
        {items.map((c) => (
          <li
            key={c.id}
            className="w-[86%] shrink-0 snap-start sm:w-[60%] lg:w-[calc((100%-2.5rem)/3)]"
          >
            <CaseStudyCard study={c} readLabel={t('read')} />
          </li>
        ))}
      </Carousel>
    </Section>
  )
}
