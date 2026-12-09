import { absoluteUrl } from '@/lib/site'

import { settingsRecipients } from '../recipients'
import { type ContactData, contactSchema } from '../schemas/contact'
import type { FormDefinition } from '../types'

const topicLabel: Record<ContactData['topic'], string> = {
  sales: 'Sales',
  support: 'Support',
  partnership: 'Partnership',
  other: 'Other',
}
const countryLabel: Record<ContactData['country'], string> = {
  eg: 'Egypt',
  sa: 'Saudi Arabia',
  ae: 'UAE',
  other: 'Other',
}

const autoReply = {
  en: {
    subject: 'We received your message | Charge+',
    title: "Thanks, we've got your message",
    hi: (name: string) => (name ? `Hi ${name},` : 'Hi,'),
    body: 'Thank you for contacting Charge+. Our team will get back to you within one working day. For anything urgent, message us on WhatsApp.',
    copy: 'Your message:',
  },
  ar: {
    subject: 'وصلتنا رسالتك | تشارج بلس',
    title: 'شكرًا لك، وصلتنا رسالتك',
    hi: (name: string) => (name ? `مرحبًا ${name}،` : 'مرحبًا،'),
    body: 'شكرًا لتواصلك مع تشارج بلس. سيتواصل معك فريقنا خلال يوم عمل واحد. للأمور العاجلة راسلنا على واتساب.',
    copy: 'رسالتك:',
  },
}

/** Contact form → Leads (source "contact") → SiteSettings → Form recipients → Contact form. */
export const contactForm: FormDefinition<typeof contactSchema> = {
  id: 'contact',
  schema: contactSchema,
  emailOf: (d) => d.email,
  toLead: (d) => ({
    source: 'contact',
    name: d.name || d.company || d.email,
    company: d.company || null,
    email: d.email,
    phone: d.phone,
    country: d.country,
    topic: d.topic,
    message: d.message,
  }),
  recipients: (payload) => settingsRecipients(payload, 'contact'),
  notification: (d, meta, leadId) => ({
    subject: `Contact form: ${topicLabel[d.topic]} – ${d.name || d.company || d.email}`,
    title: 'New message from the contact form',
    rows: [
      ['Topic', topicLabel[d.topic]],
      ['Name', d.name],
      ['Company', d.company],
      ['Email', `${d.email}${meta.emailVerified ? ' (verified)' : ''}`],
      ['Phone', d.phone],
      ['Country', countryLabel[d.country]],
      ['Country (from IP)', meta.ipCountry],
      ['Language', meta.locale === 'ar' ? 'Arabic' : 'English'],
      ['Page', meta.pageUrl],
      ['Lead in the admin', absoluteUrl(`/admin/collections/leads/${leadId}`)],
    ],
    message: { label: 'Message', text: d.message },
  }),
  autoReply: async (payload, d, meta) => {
    const s = await payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })
    if (s.formRecipients?.contactAutoReply === false) return null
    const t = autoReply[meta.locale]
    return { subject: t.subject, title: t.title, paragraphs: [t.hi(d.name), t.body, `${t.copy}\n${d.message}`] }
  },
}
