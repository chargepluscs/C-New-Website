import { getTranslations } from 'next-intl/server'

import { PlusGrid } from '@/components/ui/glow'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { partners } from '@/content/home'

export async function Partners({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Partners' })
  return (
    <Section id="partners" tone="mint" className="overflow-hidden">
      <PlusGrid tone="light" className="mask-radial" />
      <SectionHeader
        align="center"
        eyebrow={t('eyebrow')}
        lead={t('lead')}
        accent={t('accent')}
        lede={t('lede')}
      />
      {/* PLACEHOLDER: typographic badges until official partner logos/certificates are supplied. */}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {partners.map((p) => (
          <li
            key={p}
            dir="ltr"
            className="grid h-16 place-items-center rounded-2xl border border-mint-200 bg-white px-3 text-center text-sm sm:h-20 sm:text-base font-bold tracking-tight text-slate-500 shadow-soft transition hover:border-green-500/40 hover:text-forest-900 sm:text-lg"
          >
            {p}
          </li>
        ))}
      </ul>
    </Section>
  )
}
