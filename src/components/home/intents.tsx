import { ArrowRight } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { headerCopy } from '@/components/blocks/header-copy'
import { iconFor } from '@/components/icons/icon-map'
import { IconBadge } from '@/components/ui/card'
import { SectionHeader } from '@/components/ui/heading'
import { Reveal } from '@/components/ui/reveal'
import { Section } from '@/components/ui/section'
import { Link } from '@/i18n/navigation'
import type { IntentsBlock } from '@/payload-types'

/** "What do you need?" — intent cards, each routing to the right place (Net at Work style). */
export async function Intents({ locale, block }: { locale: string; block?: IntentsBlock }) {
  const t = await getTranslations({ locale, namespace: 'Intents' })
  const items = block?.items ?? []
  if (!items.length) return null
  const h = headerCopy(block, t)
  return (
    <Section id="intents" tone="light">
      <SectionHeader
        align="center"
        eyebrow={h.eyebrow}
        lead={h.lead}
        accent={h.accent}
        lede={h.lede}
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item, i) => {
          const Icon = iconFor(item.icon)
          return (
            <Reveal as="li" key={item.id ?? i} delay={i * 80} className="h-full">
              <Link
                href={item.href}
                className="group relative flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-soft transition duration-300 hover:-translate-y-1 hover:border-green-500/50 hover:shadow-lg sm:p-7"
              >
                <span
                  aria-hidden
                  className="absolute end-6 top-6 font-serif text-2xl text-slate-300 italic"
                >
                  0{i + 1}
                </span>
                <IconBadge>
                  <Icon aria-hidden />
                </IconBadge>
                <h3 className="mt-6 text-xl font-bold text-forest-900">{item.title}</h3>
                <p className="mt-3 flex-1 text-[0.95rem] leading-relaxed text-slate-600">
                  {item.body}
                </p>
                {item.cta ? (
                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-green-600">
                    {item.cta}
                    <ArrowRight
                      aria-hidden
                      className="size-4 transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1"
                    />
                  </span>
                ) : null}
              </Link>
            </Reveal>
          )
        })}
      </ul>
    </Section>
  )
}
