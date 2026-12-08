import Image from 'next/image'
import { getTranslations } from 'next-intl/server'

import { SectionHeader } from '@/components/ui/heading'
import { Section } from '@/components/ui/section'
import { getTeam, mediaUrl } from '@/lib/cms'
import type { TeamBlock } from '@/payload-types'

import { headerCopy } from './header-copy'

export async function TeamSection({ locale, block }: { locale: string; block?: Partial<TeamBlock> }) {
  const team = await getTeam(locale)
  if (!team.length) return null
  const t = await getTranslations({ locale, namespace: 'Team' })
  const h = headerCopy(block, t)
  return (
    <Section id="team" tone="mint">
      <SectionHeader eyebrow={h.eyebrow} lead={h.lead} accent={h.accent} lede={h.lede} />
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {team.map((m) => {
          const photo = mediaUrl(m.photo, 'card')
          return (
            <li key={m.id} className="rounded-3xl border border-mint-200 bg-white p-6 shadow-soft">
              <div className="relative grid aspect-square place-items-center overflow-hidden rounded-2xl bg-forest-950">
                {photo ? (
                  <Image
                    src={photo}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 20vw, (min-width: 640px) 45vw, 90vw"
                    className="object-cover"
                  />
                ) : (
                  <span aria-hidden className="text-5xl font-extrabold text-green-400">
                    {m.name.charAt(0)}
                  </span>
                )}
              </div>
              <h3 className="mt-5 text-lg font-bold text-forest-900">{m.name}</h3>
              <p className="text-sm font-medium text-green-700">{m.role}</p>
              {m.bio ? <p className="mt-3 text-sm leading-relaxed text-slate-600">{m.bio}</p> : null}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
