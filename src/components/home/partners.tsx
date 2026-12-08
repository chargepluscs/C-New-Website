import Image from 'next/image'
import { getTranslations } from 'next-intl/server'

import { headerCopy } from '@/components/blocks/header-copy'
import { PlusGrid } from '@/components/ui/glow'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { getPartners, mediaUrl } from '@/lib/cms'
import type { PartnersBlock } from '@/payload-types'

export async function Partners({ locale, block }: { locale: string; block?: Partial<PartnersBlock> }) {
  const t = await getTranslations({ locale, namespace: 'Partners' })
  const partners = await getPartners(locale)
  if (!partners.length) return null
  const h = headerCopy(block, t)
  return (
    <Section id="partners" tone="mint" className="overflow-hidden">
      <PlusGrid tone="light" className="mask-radial" />
      <SectionHeader
        align="center"
        eyebrow={h.eyebrow}
        lead={h.lead}
        accent={h.accent}
        lede={h.lede}
      />
      {/* Partners without an official badge are shown as typographic badges. */}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {partners.map((p) => {
          const logo = mediaUrl(p.logo, 'thumbnail')
          return (
            <li
              key={p.id}
              dir="ltr"
              className="grid h-16 place-items-center rounded-2xl border border-mint-200 bg-white px-3 text-center text-sm font-bold tracking-tight text-slate-500 shadow-soft transition hover:border-green-500/40 hover:text-forest-900 sm:h-20 sm:text-lg"
            >
              {logo ? (
                <Image
                  src={logo}
                  alt={p.name}
                  width={160}
                  height={56}
                  className="max-h-10 w-auto object-contain"
                />
              ) : (
                p.name
              )}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
