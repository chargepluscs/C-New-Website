'use client'

import { X } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

import { Button } from '@/components/ui/button'
import { Link } from '@/i18n/navigation'
import {
  type Consent,
  getConsent,
  onOpenCookieSettings,
  parseConsent,
  readConsentValue,
  saveConsent,
  subscribeConsent,
} from '@/lib/consent'
import { routes } from '@/lib/routes'

type Purpose = { title: string; text: string }
export type CookieLabels = {
  title: string
  body: string
  privacy: string
  accept: string
  reject: string
  choose: string
  save: string
  close: string
  alwaysOn: string
  necessary: Purpose
  analytics: Purpose
  marketing: Purpose
}

const NONE: Consent = { analytics: false, marketing: false }
const ALL: Consent = { analytics: true, marketing: true }

/**
 * Asks once which cookies the visitor allows, without blocking the page. Pages are cached, so the
 * server always renders nothing here and the browser decides after reading its own cookie.
 */
export function CookieBanner({ labels }: { labels: CookieLabels }) {
  // undefined = server render and hydration: the choice isn't known yet, so show nothing.
  const value = useSyncExternalStore<string | null | undefined>(
    subscribeConsent,
    readConsentValue,
    () => undefined,
  )
  const [reopened, setReopened] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const [draft, setDraft] = useState<Consent>(NONE)
  const panel = useRef<HTMLElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const opener = useRef<HTMLElement | null>(null)

  const decided = parseConsent(value) !== null
  const visible = value !== undefined && (!decided || reopened)

  useEffect(
    () =>
      onOpenCookieSettings(() => {
        opener.current = document.activeElement as HTMLElement | null
        setDraft(getConsent() ?? NONE)
        setChoosing(true)
        setReopened(true)
        // Already on screen: move there. Otherwise the effect below does it once rendered.
        heading.current?.focus()
      }),
    [],
  )

  // Only when the visitor asked for it: the first showing must not take the focus.
  useEffect(() => {
    if (reopened) heading.current?.focus()
  }, [reopened])

  // On phones the banner spans the bottom, so the WhatsApp and chat buttons rise above it.
  useEffect(() => {
    const el = panel.current
    if (!visible || !el) return
    const root = document.documentElement
    const phone = window.matchMedia('(max-width: 639px)')
    const update = () => {
      if (!phone.matches) return root.style.removeProperty('--cp-consent-lift')
      // Capped so the buttons never climb over the menu on a short screen.
      const lift = Math.min(el.offsetHeight + 8, window.innerHeight - 280)
      root.style.setProperty('--cp-consent-lift', `${Math.max(lift, 0)}px`)
    }
    const observer = new ResizeObserver(update)
    observer.observe(el)
    phone.addEventListener('change', update)
    update()
    return () => {
      observer.disconnect()
      phone.removeEventListener('change', update)
      root.style.removeProperty('--cp-consent-lift')
    }
  }, [visible])

  if (!visible) return null

  const close = () => {
    setReopened(false)
    setChoosing(false)
    opener.current?.focus()
    opener.current = null
  }
  const decide = (consent: Consent) => {
    saveConsent(consent)
    close()
  }

  return (
    <section
      ref={panel}
      aria-labelledby="cookie-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && decided) close()
      }}
      className="fixed inset-x-2 bottom-2 z-45 max-h-[calc(100dvh-8.5rem)] overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-forest-925 p-4 text-white shadow-2xl sm:inset-x-auto sm:start-6 sm:bottom-6 sm:w-[27rem] sm:p-6"
      data-cookie-banner
    >
      <div className="flex items-start justify-between gap-4">
        <h2
          ref={heading}
          id="cookie-title"
          tabIndex={-1}
          className="text-base font-bold outline-none sm:text-lg"
        >
          {labels.title}
        </h2>
        {decided ? (
          <button
            type="button"
            onClick={close}
            className="-me-2 -mt-2 grid size-11 shrink-0 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
          >
            <X aria-hidden className="size-5" />
            <span className="sr-only">{labels.close}</span>
          </button>
        ) : null}
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-white/80">
        {labels.body}{' '}
        <Link href={routes.privacy} className="text-green-400 underline underline-offset-4 hover:text-green-300">
          {labels.privacy}
        </Link>
      </p>

      {choosing ? (
        <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">
          <li className="py-3">
            <p className="flex justify-between gap-4 text-sm font-semibold">
              {labels.necessary.title}
              <span className="font-normal text-white/70">{labels.alwaysOn}</span>
            </p>
            <p className="mt-1 text-xs leading-relaxed text-white/70">{labels.necessary.text}</p>
          </li>
          {(['analytics', 'marketing'] as const).map((purpose) => (
            <li key={purpose} className="py-3">
              <label className="flex cursor-pointer items-center justify-between gap-4 text-sm font-semibold">
                {labels[purpose].title}
                <input
                  type="checkbox"
                  checked={draft[purpose]}
                  onChange={(e) => setDraft({ ...draft, [purpose]: e.target.checked })}
                  aria-describedby={`cookie-${purpose}`}
                  className="size-5 shrink-0 accent-green-400"
                />
              </label>
              <p id={`cookie-${purpose}`} className="mt-1 text-xs leading-relaxed text-white/70">
                {labels[purpose].text}
              </p>
            </li>
          ))}
        </ul>
      ) : null}

      {/* Accept and reject carry the same weight on purpose: refusing is as easy as agreeing. */}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button size="md" className="px-3" onClick={() => decide(NONE)}>
          {labels.reject}
        </Button>
        <Button size="md" className="px-3" onClick={() => decide(ALL)}>
          {labels.accept}
        </Button>
        <Button
          variant={choosing ? 'outline' : 'ghost'}
          size={choosing ? 'md' : 'sm'}
          className="col-span-2"
          onClick={() => (choosing ? decide(draft) : setChoosing(true))}
        >
          {choosing ? labels.save : labels.choose}
        </Button>
      </div>
    </section>
  )
}
