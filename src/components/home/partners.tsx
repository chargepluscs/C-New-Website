import Image from 'next/image'
import { getTranslations } from 'next-intl/server'

import { headerCopy } from '@/components/blocks/header-copy'
import { GlowBlobs, PlusGrid } from '@/components/ui/glow'
import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { getPartners, mediaUrl, rel } from '@/lib/cms'
import type { PartnersBlock } from '@/payload-types'

/** Soft colour behind the glass, so the frosted blur has something to show through. */
const blobs = [
  { className: 'start-[8%] top-[30%] size-[26rem]', color: 'var(--color-green-400)', opacity: 0.4 },
  { className: 'end-[6%] top-[45%] size-[24rem]', color: 'var(--color-teal-400)', opacity: 0.3, delay: -5 },
  { className: 'start-[40%] -bottom-32 size-[22rem]', color: 'var(--color-green-500)', opacity: 0.25, delay: -9 },
]

/**
 * Optical sizing: every logo gets about the same ink area, so wide wordmarks are not dwarfed by
 * square marks. Width is capped so the widest still fits its tile.
 */
function logoBox(width?: number | null, height?: number | null) {
  const aspect = width && height ? width / height : 3
  const w = Math.min(Math.sqrt(2800 * aspect), 140)
  return { width: Math.round(w), height: Math.round(w / aspect) }
}

export async function Partners({ locale, block }: { locale: string; block?: Partial<PartnersBlock> }) {
  const t = await getTranslations({ locale, namespace: 'Partners' })
  const partners = await getPartners(locale)
  if (!partners.length) return null
  const h = headerCopy(block, t)
  return (
    <Section id="partners" tone="mint" className="relative isolate overflow-hidden">
      <GlowBlobs blobs={blobs} />
      <PlusGrid tone="light" className="mask-radial" />
      <SectionHeader
        align="center"
        eyebrow={h.eyebrow}
        lead={h.lead}
        accent={h.accent}
        lede={h.lede}
      />
      {/* Equal tiles, 2 / 3 / 6 a row; a part-filled last row is centred. Each logo fits the same box.
          Partners without a logo show their name. */}
      <ul className="mx-auto flex max-w-6xl flex-wrap justify-center gap-4 sm:gap-5">
        {partners.map((p, i) => {
          const media = rel(p.logo)
          const logo = mediaUrl(p.logo, 'thumbnail')
          const box = logoBox(media?.width, media?.height)
          const tile = (
            <div className="logo-glass grid h-24 place-items-center rounded-3xl px-6 py-4 sm:h-28">
              {logo ? (
                <Image
                  src={logo}
                  alt={p.name}
                  width={box.width * 2}
                  height={box.height * 2}
                  style={{ width: box.width, height: 'auto' }}
                  className="relative z-0 max-w-full object-contain"
                />
              ) : (
                <span className="relative z-0 text-base font-bold tracking-tight text-slate-600 sm:text-lg">
                  {p.name}
                </span>
              )}
            </div>
          )
          return (
            <li
              key={p.id}
              dir="ltr"
              className="logo-float w-[calc((100%-1rem)/2)] sm:w-[calc((100%-2.5rem)/3)] lg:w-[calc((100%-6.25rem)/6)]"
              style={{ ['--d' as string]: `${-(i % 6) * 0.9}s` }}
            >
              {p.website ? (
                <a href={p.website} target="_blank" rel="noopener noreferrer" aria-label={p.name} className="block rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-600">
                  {tile}
                </a>
              ) : (
                tile
              )}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
