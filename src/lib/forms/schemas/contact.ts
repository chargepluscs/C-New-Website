import { z } from 'zod'

import { f, withPhone } from '../fields'

/** Contact form (§8.1 B): email, phone and message required. Shared by browser and server. */
export const CONTACT_TOPICS = ['sales', 'support', 'partnership', 'other'] as const
export const CONTACT_COUNTRIES = ['eg', 'sa', 'ae', 'other'] as const

export const contactSchema = withPhone(
  z.object({
    name: f.optionalText(100),
    email: f.email(),
    phoneCountry: f.phoneCountry(),
    phone: f.phone(),
    company: f.optionalText(150),
    country: z.enum(CONTACT_COUNTRIES, { error: 'choice' }).default('eg'),
    topic: z.enum(CONTACT_TOPICS, { error: 'choice' }).default('sales'),
    message: f.message(1, 3000),
  }),
)

export type ContactInput = z.input<typeof contactSchema>
export type ContactData = z.output<typeof contactSchema>
