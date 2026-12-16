/**
 * Fallback site constants. The live values come from the Payload "Site settings" global
 * (src/lib/settings.ts); these are used only where a setting is empty, e.g. on a fresh database.
 */
export const site = {
  name: 'Charge+',
  domain: 'chargepluscs.com',
  // WhatsApp number in international format, digits only.
  whatsappNumber: '201080855155',
  phones: ['+20 108 085 5155', '+20 103 322 5375'],
  email: 'info@chargepluscs.com',
  // Client help desk / ticket portal. Empty = the site's own "Coming soon" page (routes.clientPortal).
  clientPortalUrl: '',
  socials: {
    facebook: 'https://www.facebook.com/ghchargerplus',
    instagram: 'https://www.instagram.com/chargeplus92',
    youtube: 'https://www.youtube.com/@ChargePlus-cpcs',
    tiktok: 'https://www.tiktok.com/@chargepluscs',
    // PLACEHOLDER: the old site linked to linkedin.com with no company page.
    linkedin: 'https://www.linkedin.com/',
  },
} as const

export type SocialNetwork = keyof typeof site.socials

/**
 * Build-time override for every WhatsApp link (e.g. a test number on staging). When set, it
 * wins over the CMS setting.
 */
export const whatsappOverride = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || ''

/** wa.me deep link with an optional pre-filled message. */
export function whatsappHref(message?: string, number: string = whatsappOverride || site.whatsappNumber) {
  const base = `https://wa.me/${number.replace(/\D/g, '')}`
  // Strip the bidi isolate marks used around "Charge+" in Arabic copy; WhatsApp doesn't need them.
  return message
    ? `${base}?text=${encodeURIComponent(message.replace(/[⁦-⁩]/g, ''))}`
    : base
}

/** tel: link from a display-formatted phone number. */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`

/** Absolute URL of a page on this site (for WhatsApp messages and metadata). */
export const absoluteUrl = (path: string) =>
  `${(process.env.NEXT_PUBLIC_SERVER_URL || `https://${site.domain}`).replace(/\/$/, '')}${path}`
