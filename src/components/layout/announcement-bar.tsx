import { ArrowRight } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

import { Link } from '@/i18n/navigation'
import { routes } from '@/lib/routes'

/** Thin bar above the navigation. Phase 2: managed in a Payload global (on/off, text, link). */
export async function AnnouncementBar({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'Announcement' })
  return (
    <div className="relative z-40 border-b border-white/5 bg-forest-950 text-white">
      <Link
        href={routes.plans}
        className="group mx-auto flex h-11 max-w-7xl items-center justify-center gap-2.5 px-4 text-[0.8rem] sm:text-sm"
      >
        <span className="rounded-full bg-green-400 px-2 py-0.5 text-[0.7rem] font-bold tracking-wide text-forest-950 uppercase">
          {t('badge')}
        </span>
        <span className="truncate text-white/85">{t('text')}</span>
        <span className="hidden items-center gap-1 font-semibold text-green-400 group-hover:underline sm:inline-flex">
          {t('cta')}
          <ArrowRight
            aria-hidden
            className="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
          />
        </span>
      </Link>
    </div>
  )
}
