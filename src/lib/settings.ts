import { getTranslations } from 'next-intl/server'
import { cache } from 'react'

import type { SiteSetting } from '@/payload-types'

import { getSiteSettingsDoc } from './cms'
import { routes } from './routes'
import { site, type SocialNetwork, whatsappHref, whatsappOverride } from './site'

export type Office = {
  city: string
  role: string
  address: string
  phone: string
  mapUrl: string
  hq: boolean
  lon: number
  lat: number
}

export type Settings = {
  /** The one WhatsApp number (Egypt), digits only. */
  whatsappNumber: string
  phones: string[]
  email: string
  careersEmail: string
  /** "Show careers page" switch (off by default): hides links, the page and its sitemap entry. */
  showCareers: boolean
  clientPortalUrl: string
  offices: Office[]
  socials: Record<SocialNetwork, string>
  announcement: { enabled: boolean; badge: string; text: string; cta: string; href: string }
  /** SiteSettings → AI assistant switch: shows the chat button. */
  assistantEnabled: boolean
  /** SiteSettings → YouTube (§8.1 D). */
  youtube: { enabled: boolean; channelId: string | null; channelUrl: string; homeCount: number }
  /** wa.me link to the default number with a pre-filled message. */
  wa: (message?: string) => string
}

const pick = (...values: (string | null | undefined)[]) => values.find((v) => v && v.trim()) ?? ''

/**
 * Site settings for one locale: the Payload global, with src/lib/site.ts (and the announcement
 * copy in messages/*.json) filling anything left empty. NEXT_PUBLIC_WHATSAPP_NUMBER, when set,
 * overrides the WhatsApp number.
 */
export const getSettings = cache(async (locale: string): Promise<Settings> => {
  let doc: Partial<SiteSetting> = {}
  try {
    doc = await getSiteSettingsDoc(locale)
  } catch {
    // Database unavailable: run on the fallbacks rather than take the site down.
  }
  const t = await getTranslations({ locale, namespace: 'Announcement' })

  const egypt = pick(whatsappOverride, doc.whatsapp?.egypt, site.whatsappNumber)
  const phones = doc.phones?.map((p) => p.number).filter(Boolean) ?? []
  const socials = Object.fromEntries(
    (Object.keys(site.socials) as SocialNetwork[]).map((n) => [
      n,
      pick(doc.socials?.[n], site.socials[n]),
    ]),
  ) as Record<SocialNetwork, string>
  const a = doc.announcement

  return {
    whatsappNumber: egypt,
    phones: phones.length ? phones : [...site.phones],
    email: pick(doc.email, site.email),
    careersEmail: pick(doc.careersEmail, doc.email, site.email),
    showCareers: doc.showCareers === true,
    // Not localized: a full URL, or a path that the locale-aware Link prefixes.
    clientPortalUrl: pick(doc.clientPortalUrl, site.clientPortalUrl) || routes.clientPortal,
    offices: (doc.offices ?? []).map((o) => ({
      city: o.city,
      role: o.role ?? '',
      address: o.address ?? '',
      phone: o.phone ?? '',
      mapUrl: o.mapUrl ?? '',
      hq: Boolean(o.hq),
      lon: o.lon,
      lat: o.lat,
    })),
    socials,
    announcement: {
      enabled: a?.enabled ?? true,
      badge: pick(a?.badge, t('badge')),
      text: pick(a?.text, t('text')),
      cta: pick(a?.cta, t('cta')),
      href: pick(a?.href, '/plans'),
    },
    assistantEnabled: doc.assistant?.enabled === true,
    youtube: {
      enabled: doc.youtube?.enabled === true,
      channelId: doc.youtube?.channelId || null,
      channelUrl: doc.youtube?.channelUrl ?? '',
      homeCount: doc.youtube?.homeCount ?? 3,
    },
    wa: (message?: string) => whatsappHref(message, egypt),
  }
})
