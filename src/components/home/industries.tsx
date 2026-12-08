import Image from 'next/image'
import { getTranslations } from 'next-intl/server'

import { iconMap } from '@/components/icons/icon-map'
import { PlusGrid } from '@/components/ui/glow'
import { SectionHeader } from '@/components/ui/heading'
import { Reveal } from '@/components/ui/reveal'
import { Section } from '@/components/ui/section'
import { industries } from '@/content/home'
import { Link } from '@/i18n/navigation'
import { isLive, routes } from '@/lib/routes'

export async function Industries({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Industries' })
  return (
    <Section id="industries" tone="deep">
      <SectionHeader tone="dark" eyebrow={t('eyebrow')} lead={t('lead')} accent={t('accent')} />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {industries.map((ind, i) => {
          const Icon = iconMap[ind.icon]
          const href = routes.industry(ind.id)
          return (
            <Reveal as="li" key={ind.id} delay={i * 80}>
              <article className="group relative isolate flex min-h-72 flex-col justify-end overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-forest-900/70 to-forest-950 p-7 lg:min-h-[26rem]">
                {ind.image ? (
                  <>
                    <Image
                      src={ind.image}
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
                      className="absolute start-7 top-7 size-14 sm:size-20 text-green-400/80 transition duration-500 group-hover:scale-110 group-hover:text-green-400"
                    />
                  </>
                )}
                <span aria-hidden className="mb-4 font-serif text-lg text-white/40 italic">
                  0{i + 1}
                </span>
                <h3 className="text-2xl font-bold text-white">
                  {isLive(href) ? (
                    <Link href={href} className="after:absolute after:inset-0 after:content-['']">
                      {t(`items.${ind.id}.title`)}
                    </Link>
                  ) : (
                    t(`items.${ind.id}.title`)
                  )}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-white/70">
                  {t(`items.${ind.id}.body`)}
                </p>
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
