import Image from 'next/image'
import { getTranslations } from 'next-intl/server'

import { headerCopy } from '@/components/blocks/header-copy'
import { iconFor } from '@/components/icons/icon-map'
import { ButtonLink } from '@/components/ui/button'
import { PlusGrid } from '@/components/ui/glow'
import { SectionHeader } from '@/components/ui/heading'
import { Reveal } from '@/components/ui/reveal'
import { Section } from '@/components/ui/section'
import { Link } from '@/i18n/navigation'
import { getIndustries, mediaUrl } from '@/lib/cms'
import { routes } from '@/lib/routes'
import type { IndustriesBlock, Industry } from '@/payload-types'

export async function Industries({
  locale,
  block,
  industries: given,
  showAllLink = false,
  bare = false,
}: {
  locale: string
  block?: Partial<IndustriesBlock>
  industries?: Industry[]
  showAllLink?: boolean
  bare?: boolean
}) {
  const t = await getTranslations({ locale, namespace: 'Industries' })
  const industries = given ?? (await getIndustries(locale))
  if (!industries.length) return null
  const h = headerCopy(block, t)
  const cols = industries.length % 3 === 0 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
  return (
    <Section id="industries" tone="deep">
      {bare ? (
        <h2 className="sr-only">{h.eyebrow}</h2>
      ) : (
        <SectionHeader
          tone="dark"
          eyebrow={h.eyebrow}
          lead={h.lead}
          accent={h.accent}
          lede={h.lede}
          action={
            showAllLink ? (
              <ButtonLink href={routes.industries} variant="outline">
                {t('cta')}
              </ButtonLink>
            ) : null
          }
        />
      )}
      <ul className={`grid gap-4 sm:grid-cols-2 ${cols}`}>
        {industries.map((ind, i) => {
          const Icon = iconFor(ind.icon)
          const image = mediaUrl(ind.image, 'card')
          return (
            <Reveal as="li" key={ind.id} delay={i * 80}>
              <article className="group relative isolate flex min-h-72 flex-col justify-end overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-forest-900/70 to-forest-950 p-7 lg:min-h-[26rem]">
                {image ? (
                  <>
                    <Image
                      src={image}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                      className="-z-20 object-cover transition duration-700 group-hover:scale-105"
                    />
                    <div
                      aria-hidden
                      className="absolute inset-0 -z-10 bg-gradient-to-t from-forest-950 via-forest-950/70 to-forest-950/10"
                    />
                  </>
                ) : (
                  <>
                    <PlusGrid className="opacity-70 transition-opacity duration-500 [mask-image:linear-gradient(to_bottom,black,transparent_75%)] group-hover:opacity-100" />
                    <div
                      aria-hidden
                      className="glow-blob start-1/2 top-0 size-64 -translate-x-1/2 [--blob-color:var(--color-green-500)] [--blob-opacity:0.25] group-hover:[--blob-opacity:0.45]"
                    />
                    <Icon
                      aria-hidden
                      strokeWidth={1.2}
                      className="absolute start-7 top-7 size-14 text-green-400/80 transition duration-500 group-hover:scale-110 group-hover:text-green-400 sm:size-20"
                    />
                  </>
                )}
                <span aria-hidden className="mb-4 font-serif text-lg text-white/40 italic">
                  0{i + 1}
                </span>
                <h3 className="text-2xl font-bold text-white">
                  <Link
                    href={routes.industry(ind.slug)}
                    className="after:absolute after:inset-0 after:content-['']"
                  >
                    {ind.title}
                  </Link>
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-white/70">{ind.summary}</p>
                <span
                  aria-hidden
                  className="mt-6 h-px w-12 bg-green-400 transition-all duration-500 group-hover:w-24"
                />
              </article>
            </Reveal>
          )
        })}
      </ul>
    </Section>
  )
}
