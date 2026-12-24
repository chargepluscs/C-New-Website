/**
 * The visitor's cookie choice, kept in the first-party cookie `cp_consent`.
 *
 * Browser only: pages are cached for everyone, so the server must never read this cookie or vary
 * a page by it. Any script that measures visits or ads must check `getConsent()` before loading
 * and follow `subscribeConsent()` for later changes (docs/GOOGLE_META_PLAN.md).
 */
export type Consent = { analytics: boolean; marketing: boolean }

export const CONSENT_COOKIE = 'cp_consent'
/** Raise this when a new purpose is added, so everyone is asked again. */
const VERSION = 1
/** Ask again after 180 days. */
const MAX_AGE = 180 * 24 * 60 * 60

const CHANGE_EVENT = 'cp:consent'
const OPEN_EVENT = 'cp:consent-open'

export const serializeConsent = (c: Consent) =>
  `${VERSION}.a${c.analytics ? 1 : 0}.m${c.marketing ? 1 : 0}`

/** Null for a missing, damaged or older-version value: the visitor is asked again. */
export function parseConsent(raw: string | null | undefined): Consent | null {
  const m = /^(\d+)\.a([01])\.m([01])$/.exec(raw ?? '')
  if (!m || Number(m[1]) !== VERSION) return null
  return { analytics: m[2] === '1', marketing: m[3] === '1' }
}

/** Holds the choice for this page view when the browser refuses cookies. */
let fallback: string | null = null

/** The raw cookie value: a string, so React can compare snapshots. */
export function readConsentValue(): string | null {
  const pair = document.cookie.split('; ').find((c) => c.startsWith(`${CONSENT_COOKIE}=`))
  return pair ? pair.slice(CONSENT_COOKIE.length + 1) : fallback
}

/** The choice, or null while the visitor has not made one (treat null as "no"). */
export const getConsent = (): Consent | null =>
  typeof document === 'undefined' ? null : parseConsent(readConsentValue())

export function saveConsent(consent: Consent) {
  const value = serializeConsent(consent)
  fallback = value
  const secure = window.location.protocol === 'https:' ? ';Secure' : ''
  document.cookie = `${CONSENT_COOKIE}=${value};path=/;max-age=${MAX_AGE};SameSite=Lax${secure}`
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function subscribeConsent(listener: () => void) {
  window.addEventListener(CHANGE_EVENT, listener)
  return () => window.removeEventListener(CHANGE_EVENT, listener)
}

/** Reopens the banner on its choices (the footer's "Cookie settings"). */
export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN_EVENT))

export function onOpenCookieSettings(listener: () => void) {
  window.addEventListener(OPEN_EVENT, listener)
  return () => window.removeEventListener(OPEN_EVENT, listener)
}
