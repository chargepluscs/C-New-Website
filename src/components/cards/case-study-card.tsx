import { ArrowRight } from 'lucide-react'
import Image from 'next/image'

import { PlusGrid } from '@/components/ui/glow'
import { Link } from '@/i18n/navigation'
import { mediaUrl, rel, rels } from '@/lib/cms'
import { routes } from '@/lib/routes'
import type { CaseStudy, Industry, Service } from '@/payload-types'

/** Dark case-study card with the headline metric. The whole card links to the story. */
export function CaseStudyCard({
  study,
  readLabel,
  headingLevel: H = 'h3',
}: {
  study: CaseStudy
  readLabel: string
  headingLevel?: 'h2' | 'h3'
}) {
  const logo = rel(study.clientLogo)
  const industry = rel<Industry>(study.industry)
  const services = rels<Service>(study.services)
  return (
    <article className="group relative isolate flex h-full flex-col overflow-hidden rounded-3xl bg-forest-950 p-7 text-white sm:p-8">
      <PlusGrid className="opacity-50 [mask-image:linear-gradient(to_top,transparent_30%,black)]" />
      <div
        aria-hidden
        className="glow-blob -end-28 -top-28 size-72 [--blob-color:var(--color-green-500)] [--blob-opacity:0.35]"
      />
      <div className="flex items-center justify-between gap-3">
        {logo && mediaUrl(logo) ? (
          <span className="grid h-11 w-28 place-items-center rounded-lg bg-white px-2.5">
            <Image
              src={mediaUrl(logo)!}
              alt=""
              width={120}
              height={44}
              unoptimized
              className="max-h-8 w-auto object-contain"
            />
          </span>
        ) : (
          <span className="text-lg font-bold">{study.client}</span>
        )}
        {industry ? (
          <span className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/70">
            {industry.title}
          </span>
        ) : null}
      </div>
      <p className="mt-10 text-5xl leading-none font-extrabold tracking-tight text-green-400 sm:text-6xl">
        <bdi>{study.metric}</bdi>
      </p>
      <p className="mt-3 text-sm text-white/70">{study.metricLabel}</p>
      <H className="mt-8 text-xl leading-snug font-bold">
        <span className="sr-only">{study.client}: </span>
        <Link
          href={routes.caseStudy(study.slug)}
          className="after:absolute after:inset-0 after:content-['']"
        >
          {study.title}
        </Link>
      </H>
      {services.length ? (
        <ul className="mt-5 flex flex-wrap gap-2">
          {services.map((s) => (
            <li key={s.id} className="rounded-full bg-white/[0.06] px-3 py-1 text-xs text-white/75">
              {s.title}
            </li>
          ))}
        </ul>
      ) : null}
      {study.detail ? (
        <p className="mt-auto pt-6 text-xs text-white/55">
          <bdi>{study.detail}</bdi>
        </p>
      ) : null}
      <span
        aria-hidden
        className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-green-400"
      >
        {readLabel}
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 rtl:-scale-x-100" />
      </span>
    </article>
  )
}
