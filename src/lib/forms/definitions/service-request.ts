import type { Payload } from 'payload'

import { absoluteUrl } from '@/lib/site'
import type { Service } from '@/payload-types'

import { settingsRecipients, verifiedEmails } from '../recipients'
import { type ServiceRequestData, serviceRequestSchema } from '../schemas/service-request'
import type { FormDefinition } from '../types'

/** The published service with this slug (English title for the staff email), or null. */
async function findService(payload: Payload, slug: string): Promise<Service | null> {
  const res = await payload.find({
    collection: 'services',
    where: { slug: { equals: slug } },
    locale: 'en',
    depth: 0,
    limit: 1,
    overrideAccess: false,
  })
  return res.docs[0] ?? null
}

const label = (d: ServiceRequestData, service: Service | null) => service?.title ?? d.service

/**
 * "Request this service" → Leads (source "service-request", linked to the service) → the
 * service's own request email, else SiteSettings → Form recipients → Service requests.
 */
export const serviceRequestForm: FormDefinition<typeof serviceRequestSchema> = {
  id: 'service-request',
  schema: serviceRequestSchema,
  emailOf: (d) => d.email,
  toLead: async (d, _meta, payload) => {
    const service = await findService(payload, d.service)
    return {
      source: 'service-request',
      service: service?.id ?? null,
      name: d.name || d.company,
      company: d.company,
      email: d.email,
      phone: d.phone,
      // Kept in the message too, so the request still says what was asked for if the service is
      // renamed or removed later.
      message: [`Service: ${label(d, service)}`, d.note].filter(Boolean).join('\n\n'),
    }
  },
  recipients: async (payload, d) => {
    const service = await findService(payload, d.service)
    const own = await verifiedEmails(payload, service?.requestRecipients)
    return own.length ? own : settingsRecipients(payload, 'serviceRequests')
  },
  notification: async (d, meta, leadId, payload) => {
    const service = await findService(payload, d.service)
    return {
      subject: `Service request: ${label(d, service)} – ${d.company}`,
      title: `New request for ${label(d, service)}`,
      rows: [
        ['Service', label(d, service)],
        ['Company', d.company],
        ['Contact name', d.name],
        ['Email', `${d.email}${meta.emailVerified ? ' (verified)' : ''}`],
        ['Phone', d.phone],
        ['Language', meta.locale === 'ar' ? 'Arabic' : 'English'],
        ['Country (from IP)', meta.ipCountry],
        ['Page', meta.pageUrl],
        ['Lead in the admin', absoluteUrl(`/admin/collections/leads/${leadId}`)],
      ],
      message: d.note ? { label: 'Note', text: d.note } : undefined,
    }
  },
}
