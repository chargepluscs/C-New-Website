/**
 * Site-wide constants. Phase 2 moves most of these into a Payload "Site settings" global.
 * Values marked PLACEHOLDER must be confirmed by Charge+ before launch.
 */
export const site = {
  name: 'Charge+',
  domain: 'chargepluscs.com',
  // WhatsApp number in international format, digits only. Overridable per build via env.
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '201080855155',
  phones: ['+20 108 085 5155', '+20 103 322 5375'],
  email: 'info@chargepluscs.com',
  // Odoo help desk (from the old site).
  clientPortalUrl: 'https://odoo8.chargepluscs.com',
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

/** wa.me deep link with an optional pre-filled message. */
export function whatsappHref(message?: string) {
  const base = `https://wa.me/${site.whatsappNumber}`
  // Strip the bidi isolate marks used around "Charge+" in Arabic copy; WhatsApp doesn't need them.
  return message
    ? `${base}?text=${encodeURIComponent(message.replace(/[\u2066-\u2069]/g, ''))}`
    : base
}

/** tel: link from a display-formatted phone number. */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`
