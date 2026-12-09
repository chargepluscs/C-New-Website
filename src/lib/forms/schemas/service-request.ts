import { z } from 'zod'

import { f, withPhone } from '../fields'

/**
 * "Request this service" (§8.1 C): company, email and phone required. `service` is the service's
 * slug, filled in by the page; the server looks the service up again.
 */
export const serviceRequestSchema = withPhone(
  z.object({
    service: z
      .string({ error: 'required' })
      .trim()
      .min(1, { error: 'required' })
      .max(120, { error: 'tooLong' })
      .regex(/^[a-z0-9-]+$/, { error: 'choice' }),
    company: f.company(),
    name: f.optionalText(100),
    email: f.email(),
    phoneCountry: f.phoneCountry(),
    phone: f.phone(),
    note: f.optionalMessage(1000),
  }),
)

export type ServiceRequestInput = z.input<typeof serviceRequestSchema>
export type ServiceRequestData = z.output<typeof serviceRequestSchema>
