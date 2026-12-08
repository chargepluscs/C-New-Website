import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { PostCard } from '@/components/cards/post-card'
import { FilterableGrid } from '@/components/filter/filterable-grid'
import { FinalCta } from '@/components/home/final-cta'
import { Section } from '@/components/ui/section'
import { getPosts, rel } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'
import { routes } from '@/lib/routes'
import type { PostCategory } from '@/payload-types'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'InsightsPage' })
  return pageMetadata({ locale, path: routes.insights, title: t('title'), description: t('lede') })
}

export default async function InsightsPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'InsightsPage' })
  const ti = await getTranslations({ locale, namespace: 'Insights' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const posts = await getPosts(locale)
  const categories = new Map<string, string>()
  for (const p of posts) {
    const c = rel<PostCategory>(p.category)
    if (c) categories.set(c.slug, c.title)
  }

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
          filters={
            categories.size > 1
              ? [
                  {
                    name: 'category',
                    label: t('filterCategory'),
                    allLabel: t('allCategories'),
                    options: [...categories].map(([value, label]) => ({ value, label })),
                  },
                ]
              : []
          }
          items={posts.map((p) => ({
            key: String(p.id),
            tags: { category: [rel<PostCategory>(p.category)?.slug ?? ''] },
          }))}
        >
          {posts.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              locale={locale}
              showImage
              minReadLabel={ti('minRead', { minutes: p.readingMinutes ?? 5 })}
            />
          ))}
        </FilterableGrid>
      </Section>
      <FinalCta locale={locale} />
    </>
  )
}
