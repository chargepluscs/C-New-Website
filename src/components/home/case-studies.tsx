import { ArrowRight } from 'lucide-react'
import Image from 'next/image'
import { getTranslations } from 'next-intl/server'

import { ButtonLink } from '@/components/ui/button'
import { Carousel } from '@/components/ui/carousel'
import { PlusGrid } from '@/components/ui/glow'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { caseStudies } from '@/content/home'
import { Link } from '@/i18n/navigation'
import { isLive, routes } from '@/lib/routes'

export async function CaseStudies({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'CaseStudies' })
  const tc = await getTranslations({ locale, namespace: 'Common' })
  const ts = await getTranslations({ locale, namespace: 'Services.items' })

  return (
    <Section id="case-studies" tone="light">
      <SectionHeader
        eyebrow={t('eyebrow')}
        lead={t('lead')}
        accent={t('accent')}
        action={
          isLive(routes.caseStudies) ? (
            <ButtonLink href={routes.caseStudies} variant="outline-dark">
              {t('cta')}
            </ButtonLink>
          ) : null
        }
        className="mb-4 sm:mb-6"
      />
      <Carousel label={t('eyebrow')} prevLabel={tc('previous')} nextLabel={tc('next')}>
        {caseStudies.map((c) => {
          const href = routes.caseStudy(c.id)
          const k = (f: string) => t(`items.${c.id}.${f}`)
          return (
            <li
              key={c.id}
              className="w-[86%] shrink-0 snap-start sm:w-[60%] lg:w-[calc((100%-2.5rem)/3)]"
            >
              <article className="group relative isolate flex h-full flex-col overflow-hidden rounded-3xl bg-forest-950 p-7 text-white sm:p-8">
                <PlusGrid className="opacity-50 [mask-image:linear-gradient(to_top,transparent_30%,black)]" />
                <div
                  aria-hidden
                  className="glow-blob -end-28 -top-28 size-72 [--blob-color:var(--color-green-500)] [--blob-opacity:0.35]"
                />
                <div className="flex items-center justify-between gap-3">
                  {c.logo ? (
                    <span className="grid h-11 w-28 place-items-center rounded-lg bg-white px-2.5">
                      <Image
                        src={c.logo}
                        alt=""
                        width={120}
                        height={44}
                        unoptimized
                        className="max-h-8 w-auto object-contain"
                      />
                    </span>
                  ) : (
                    <span className="text-lg font-bold">{k('client')}</span>
                  )}
                  <span className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/70">
                    {k('industry')}
                  </span>
                </div>
                <p className="mt-10 text-5xl leading-none font-extrabold tracking-tight text-green-400 sm:text-6xl">
                  <bdi>{k('metric')}</bdi>
                </p>
                <p className="mt-3 text-sm text-white/70">{k('metricLabel')}</p>
                <h3 className="mt-8 text-xl leading-snug font-bold">
                  <span className="sr-only">{k('client')}: </span>
                  {isLive(href) ? (
                    <Link href={href} className="after:absolute after:inset-0 after:content-['']">
                      {k('title')}
                    </Link>
                  ) : (
                    k('title')
                  )}
                </h3>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {c.services.map((s) => (
                    <li
                      key={s}
                      className="rounded-full bg-white/[0.06] px-3 py-1 text-xs text-white/75"
                    >
                      {ts(`${s}.title`)}
                    </li>
                  ))}
                </ul>
                <p className="mt-auto pt-6 text-xs text-white/55">
                  <bdi>{k('detail')}</bdi>
                </p>
                {isLive(href) ? (
                  <span
                    aria-hidden
                    className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-green-400"
                  >
                    {t('read')}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 rtl:-scale-x-100" />
                  </span>
                ) : null}
              </article>
            </li>
          )
        })}
      </Carousel>
    </Section>
  )
}
