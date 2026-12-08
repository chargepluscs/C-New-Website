import { ArrowRight } from 'lucide-react'
import Image from 'next/image'

import { Link } from '@/i18n/navigation'
import { mediaUrl, rel } from '@/lib/cms'
import { routes } from '@/lib/routes'
import type { Post, PostCategory } from '@/payload-types'

export const formatDate = (locale: string, iso: string) =>
  new Intl.DateTimeFormat(`${locale}-u-nu-latn`, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(iso))

/** Insight card; the whole card links to the article. */
export function PostCard({
  post,
  locale,
  minReadLabel,
  showImage = false,
  headingLevel: H = 'h3',
}: {
  post: Post
  locale: string
  minReadLabel: string
  showImage?: boolean
  headingLevel?: 'h2' | 'h3'
}) {
  const category = rel<PostCategory>(post.category)
  const cover = showImage ? mediaUrl(post.coverImage, 'card') : null
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft transition hover:-translate-y-1 hover:border-green-500/40 hover:shadow-lg">
      {cover ? (
        <div className="relative aspect-[16/9] bg-mint-100">
          <Image
            src={cover}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col p-7">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
          {category ? (
            <span className="rounded-full bg-mint-100 px-3 py-1 font-semibold text-green-700">
              {category.title}
            </span>
          ) : null}
          <time dateTime={post.publishedAt}>{formatDate(locale, post.publishedAt)}</time>
        </div>
        <H className="mt-6 text-xl leading-snug font-bold text-forest-900">
          <Link
            href={routes.insight(post.slug)}
            className="after:absolute after:inset-0 after:content-['']"
          >
            {post.title}
          </Link>
        </H>
        <p className="mt-3 flex-1 text-[0.95rem] leading-relaxed text-slate-600">{post.excerpt}</p>
        <p className="mt-6 flex items-center justify-between text-sm text-slate-500">
          {minReadLabel}
          <ArrowRight
            aria-hidden
            className="size-4 text-green-600 transition-transform group-hover:translate-x-1 rtl:-scale-x-100"
          />
        </p>
      </div>
    </article>
  )
}
