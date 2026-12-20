import { ExternalLink } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { PageHero } from '@/components/blocks/page-hero'
import { formatDate, PostCard } from '@/components/cards/post-card'
import { FinalCta } from '@/components/home/final-cta'
import { RichText } from '@/components/rich-text'
import { Section } from '@/components/ui/section'
import { VideoCard } from '@/components/video/video-card'
import { Link } from '@/i18n/navigation'
import { getPost, getPosts, mediaUrl, rel, rels } from '@/lib/cms'
import { pageMetadata } from '@/lib/metadata'
import { articleSchema } from '@/lib/structured-data'
import { notFoundOrRedirect } from '@/lib/not-found'
import { routes } from '@/lib/routes'
import { watchUrl } from '@/lib/youtube/ids'
import type { PostCategory, Service, Team } from '@/payload-types'

type Props = { params: Promise<{ locale: string; slug: string }> }

export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params
  const post = await getPost(slug, locale)
  if (!post) return {}
  const meta = pageMetadata({
    locale,
    path: routes.insight(slug),
    title: post.title,
    description: post.excerpt,
    meta: post.meta,
    image: post.coverImage,
    type: 'article',
    noindex: Boolean(post.isPlaceholder),
  })
  return {
    ...meta,
    openGraph: {
      ...meta.openGraph,
      type: 'article',
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
    },
  }
}

export default async function InsightPage({ params }: Props) {
  const { locale, slug } = await params
  setRequestLocale(locale)
  const post = await getPost(slug, locale)
  if (!post) return notFoundOrRedirect(`/${locale}${routes.insight(slug)}`)

  const t = await getTranslations({ locale, namespace: 'InsightsPage' })
  const ti = await getTranslations({ locale, namespace: 'Insights' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const tv = await getTranslations({ locale, namespace: 'Videos' })
  const category = rel<PostCategory>(post.category)
  const author = rel<Team>(post.author)
  const services = rels<Service>(post.relatedServices)
  const cover = mediaUrl(post.coverImage, 'hero')
  const more = (await getPosts(locale, 4)).filter((p) => p.id !== post.id).slice(0, 3)

  const jsonLd = articleSchema({
    locale,
    path: routes.insight(slug),
    headline: post.title,
    description: post.excerpt,
    image: cover,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: author?.name,
  })

  return (
    <>
      <PageHero
        crumbs={[
          { label: tc('home'), href: '/' },
          { label: t('title'), href: routes.insights },
          { label: post.title },
        ]}
        crumbsLabel={tc('breadcrumbs')}
        eyebrow={category?.title}
        lead={post.title}
        lede={post.excerpt}
      >
        <p className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/65">
          {author ? <span>{author.name}</span> : null}
          <time dateTime={post.publishedAt}>{formatDate(locale, post.publishedAt)}</time>
          <span>{ti('minRead', { minutes: post.readingMinutes ?? 5 })}</span>
        </p>
      </PageHero>

      <Section tone="light">
        <article className="mx-auto max-w-3xl">
          {cover ? (
            <div className="relative mb-12 aspect-[16/9] overflow-hidden rounded-3xl">
              <Image src={cover} alt="" fill priority sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
            </div>
          ) : null}
          <RichText data={post.body} locale={locale} />
          {post.videoId ? (
            <section aria-labelledby="post-video" className="mt-14">
              <h2
                id="post-video"
                className="mb-6 text-2xl font-extrabold tracking-tight text-forest-900 rtl:font-bold rtl:tracking-normal"
              >
                {t('video')}
              </h2>
              <VideoCard
                video={{ id: post.videoId, title: post.title }}
                locale={locale}
                playLabel={tv.raw('play') as string}
              />
              <a
                href={watchUrl(post.videoId)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-green-700 hover:text-green-600"
              >
                {tv('youtube')}
                <ExternalLink aria-hidden className="size-4" />
              </a>
            </section>
          ) : null}
          {services.length ? (
            <aside className="mt-14 rounded-3xl border border-slate-200 bg-mint-50 p-7">
              <h2 className="text-sm font-semibold tracking-[0.14em] text-slate-500 uppercase rtl:tracking-normal">
                {t('relatedServices')}
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {services.map((s) => (
                  <li key={s.id}>
                    <Link
                      href={routes.service(s.slug)}
                      className="inline-flex rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-forest-900 hover:border-green-600 hover:text-green-700"
                    >
                      {s.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          ) : null}
        </article>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      </Section>

      {more.length ? (
        <Section tone="mint" aria-labelledby="more-insights">
          <h2
            id="more-insights"
            className="mb-8 text-3xl font-extrabold tracking-tight text-forest-900 uppercase rtl:font-bold rtl:tracking-normal"
          >
            {t('more')}
          </h2>
          <ul className="grid gap-5 lg:grid-cols-3">
            {more.map((p) => (
              <li key={p.id}>
                <PostCard
                  post={p}
                  locale={locale}
                  minReadLabel={ti('minRead', { minutes: p.readingMinutes ?? 5 })}
                />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      <FinalCta locale={locale} />
    </>
  )
}
