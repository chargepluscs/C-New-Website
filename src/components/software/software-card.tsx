import { AppWindow, ArrowUpRight, PlayCircle } from 'lucide-react'
import Image from 'next/image'

import { Link } from '@/i18n/navigation'
import { mediaUrl, rel } from '@/lib/cms'
import { routes } from '@/lib/routes'
import type { Client, Software } from '@/payload-types'

/** The item's logo, else its client's logo. */
export function softwareLogo(item: Software, size: 'thumbnail' | 'card' = 'card') {
  return mediaUrl(item.logo, size) ?? mediaUrl(rel<Client>(item.client)?.logo, size)
}

/** Card: logo, title and summary; the whole card links to the item's page. */
export function SoftwareCard({
  item,
  labels,
}: {
  item: Software
  labels: { demo: string; details: string }
}) {
  const logo = softwareLogo(item)
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-soft transition hover:-translate-y-1 hover:border-green-500/40 hover:shadow-lg">
      <div className="relative grid aspect-[16/9] place-items-center border-b border-slate-100 bg-mint-50">
        {logo ? (
          <Image
            src={logo}
            alt=""
            fill
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
            className="object-contain p-8 transition duration-500 group-hover:scale-105"
          />
        ) : (
          <AppWindow aria-hidden strokeWidth={1.2} className="size-16 text-green-600/60" />
        )}
        {item.videoId ? (
          <span className="absolute end-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-green-700 shadow-soft">
            <PlayCircle aria-hidden className="size-3.5" />
            {labels.demo}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-lg leading-snug font-bold text-forest-900">
          <Link href={routes.softwareItem(item.slug)} className="after:absolute after:inset-0 after:content-['']">
            <bdi>{item.title}</bdi>
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">{item.summary}</p>
        <p className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-green-700">
          {labels.details}
          <ArrowUpRight aria-hidden className="size-4 rtl:-scale-x-100" />
        </p>
      </div>
    </article>
  )
}
