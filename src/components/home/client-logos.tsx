import Image from 'next/image'
import { getTranslations } from 'next-intl/server'

import { Marquee } from '@/components/ui/marquee'
import { clientLogos } from '@/content/home'

export async function ClientLogos({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Clients' })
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
        {t('label')}
      </h2>
      <Marquee durationSeconds={45}>
        {clientLogos.map((c) => (
          <li
            key={c.id}
            className="grid h-20 w-44 shrink-0 place-items-center rounded-2xl bg-white px-5 py-3 sm:w-52"
          >
            <Image
              src={c.logo}
              alt={c.name}
              width={c.width}
              height={c.height}
              unoptimized
              className="max-h-12 w-auto object-contain opacity-80 grayscale transition duration-300 hover:opacity-100 hover:grayscale-0"
            />
          </li>
        ))}
      </Marquee>
    </section>
  )
}
