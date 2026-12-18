import Image from 'next/image'
import { getTranslations } from 'next-intl/server'

import { Marquee } from '@/components/ui/marquee'
import { getClients, mediaUrl, rel } from '@/lib/cms'
import type { ClientLogosBlock } from '@/payload-types'

export async function ClientLogos({ locale, block }: { locale: string; block?: ClientLogosBlock }) {
  const t = await getTranslations({ locale, namespace: 'Clients' })
  const clients = (await getClients(locale)).filter((c) => mediaUrl(c.logo))
  if (!clients.length) return null
  return (
    <section
      id="clients"
      aria-labelledby="clients-title"
      className="relative bg-forest-950 pt-6 pb-12 text-white"
    >
      <h2
        id="clients-title"
        className="mb-2 text-center text-xs font-semibold tracking-[0.2em] text-white/60 uppercase rtl:tracking-normal"
      >
        {block?.label || t('label')}
      </h2>
      <Marquee durationSeconds={55} className="py-10">
        {clients.map((c, i) => {
          const logo = rel(c.logo)!
          return (
            <li
              key={c.id}
              className="logo-float mx-2 shrink-0"
              style={{ ['--d' as string]: `${-(i % 6) * 0.9}s` }}
            >
              <div className="logo-gloss grid h-28 w-52 place-items-center rounded-3xl px-7 py-5 sm:h-32 sm:w-64">
                <Image
                  src={mediaUrl(logo)!}
                  alt={c.name}
                  width={logo.width ?? 240}
                  height={logo.height ?? 120}
                  unoptimized
                  className="relative z-0 max-h-16 w-auto object-contain drop-shadow-[0_2px_3px_rgb(0_0_0/0.12)] sm:max-h-20"
                />
              </div>
            </li>
          )
        })}
      </Marquee>
    </section>
  )
}
