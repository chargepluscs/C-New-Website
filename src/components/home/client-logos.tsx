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
      className="relative bg-forest-950 pt-4 pb-16 text-white"
    >
      <h2
        id="clients-title"
        className="mb-8 text-center text-xs font-semibold tracking-[0.2em] text-white/60 uppercase rtl:tracking-normal"
      >
        {block?.label || t('label')}
      </h2>
      <Marquee durationSeconds={45}>
        {clients.map((c) => {
          const logo = rel(c.logo)!
          return (
            <li
              key={c.id}
              className="grid h-20 w-44 shrink-0 place-items-center rounded-2xl bg-white px-5 py-3 sm:w-52"
            >
              <Image
                src={mediaUrl(logo)!}
                alt={c.name}
                width={logo.width ?? 240}
                height={logo.height ?? 120}
                unoptimized
                className="max-h-12 w-auto object-contain opacity-80 grayscale transition duration-300 hover:opacity-100 hover:grayscale-0"
              />
            </li>
          )
        })}
      </Marquee>
    </section>
  )
}
