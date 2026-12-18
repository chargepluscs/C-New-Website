import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { ArticleCard, PostCard } from '@/components/cards/post-card'
import { FilterableGrid } from '@/components/filter/filterable-grid'
import { FinalCta } from '@/components/home/final-cta'
import { Section } from '@/components/ui/section'
import { richTextToPlain } from '@/lib/assistant/text'
import { getCaseStudies, getPosts, mediaUrl, rel } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'
import { routes } from '@/lib/routes'
import type { CaseStudy, Post, PostCategory } from '@/payload-types'

type Props = { params: Promise<{ locale: string }> }

/** Case studies are listed here too, as on the old blog, under one "Success stories" topic. */
const STORIES = 'success-stories'

type Item = { kind: 'post'; post: Post; date: string } | { kind: 'story'; study: CaseStudy; date: string }

const readingMinutes = (study: CaseStudy) => {
  const words = [study.challenge, study.solution, study.results]
    .map((r) => richTextToPlain(r))
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length
  return Math.max(1, Math.round(words / 200))
}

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
  const [posts, studies] = await Promise.all([getPosts(locale), getCaseStudies(locale)])
  const items: Item[] = [
    ...posts.map((post) => ({ kind: 'post' as const, post, date: post.publishedAt })),
    ...studies.map((study) => ({ kind: 'story' as const, study, date: study.publishedAt ?? study.createdAt })),
  ].sort((a, b) => b.date.localeCompare(a.date))
  const categories = new Map<string, string>()
  if (studies.length) categories.set(STORIES, t('successStories'))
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
          items={items.map((it) =>
            it.kind === 'post'
              ? { key: `post-${it.post.id}`, tags: { category: [rel<PostCategory>(it.post.category)?.slug ?? ''] } }
              : { key: `story-${it.study.id}`, tags: { category: [STORIES] } },
          )}
        >
          {items.map((it) =>
            it.kind === 'post' ? (
              <PostCard
                key={`post-${it.post.id}`}
                post={it.post}
                locale={locale}
                showImage
                minReadLabel={ti('minRead', { minutes: it.post.readingMinutes ?? 5 })}
              />
            ) : (
              <ArticleCard
                key={`story-${it.study.id}`}
                href={routes.caseStudy(it.study.slug)}
                title={it.study.title}
                excerpt={it.study.summary}
                date={it.date}
                category={t('successStories')}
                cover={mediaUrl(it.study.coverImage, 'card')}
                locale={locale}
                minReadLabel={ti('minRead', { minutes: readingMinutes(it.study) })}
              />
            ),
          )}
        </FilterableGrid>
      </Section>
      <FinalCta locale={locale} />
    </>
  )
}
