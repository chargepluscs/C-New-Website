import { ArrowRight } from 'lucide-react'

import { SmartLink } from '@/components/ui/smart-link'
import { getSettings } from '@/lib/settings'

/** Thin bar above the navigation, managed in Site settings → Announcement bar. */
export async function AnnouncementBar({ locale }: { locale: string }) {
  const { announcement: a } = await getSettings(locale)
  if (!a.enabled || !a.text) return null
  return (
    <div className="relative z-40 border-b border-white/5 bg-forest-950 text-white">
      <SmartLink
        href={a.href || '/'}
        className="group mx-auto flex h-11 max-w-7xl items-center justify-center gap-2.5 px-4 text-[0.8rem] sm:text-sm"
      >
        {a.badge ? (
          <span className="rounded-full bg-green-400 px-2 py-0.5 text-[0.7rem] font-bold tracking-wide text-forest-950 uppercase">
            {a.badge}
          </span>
        ) : null}
        <span className="truncate text-white/85">{a.text}</span>
        {a.cta ? (
          <span className="hidden items-center gap-1 font-semibold text-green-400 group-hover:underline sm:inline-flex">
            {a.cta}
            <ArrowRight
              aria-hidden
              className="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
            />
          </span>
        ) : null}
      </SmartLink>
    </div>
  )
}
