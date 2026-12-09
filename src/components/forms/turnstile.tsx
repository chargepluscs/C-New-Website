'use client'

import { useEffect, useRef } from 'react'

import { TURNSTILE_FIELD } from '@/lib/turnstile'

/**
 * Cloudflare Turnstile widget. Place inside a <form>: it adds a hidden `cf-turnstile-response`
 * field that the server checks with verifyTurnstile(). Renders nothing when no site key is set
 * (local development).
 */

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string
  remove: (id: string) => void
}
declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let scriptPromise: Promise<void> | null = null

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = SCRIPT_SRC
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => {
      scriptPromise = null
      reject(new Error('Turnstile failed to load'))
    }
    document.head.appendChild(s)
  })
  return scriptPromise
}

export function Turnstile({
  locale,
  action,
  onToken,
}: {
  locale: string
  /** Shown in Cloudflare's analytics, e.g. "assessment", "quiz", "assistant". */
  action?: string
  onToken?: (token: string | null) => void
}) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!siteKey || !ref.current) return
    let id: string | undefined
    let cancelled = false
    loadScript()
      .then(() => {
        if (cancelled || !ref.current || !window.turnstile) return
        id = window.turnstile.render(ref.current, {
          sitekey: siteKey,
          action,
          language: locale,
          theme: 'light',
          'response-field-name': TURNSTILE_FIELD,
          callback: (token: string) => onToken?.(token),
          'expired-callback': () => onToken?.(null),
          'error-callback': () => onToken?.(null),
        })
      })
      .catch(() => onToken?.(null))
    return () => {
      cancelled = true
      if (id) window.turnstile?.remove(id)
    }
  }, [siteKey, action, locale, onToken])

  if (!siteKey) return null
  return <div ref={ref} className="min-h-[65px]" />
}
