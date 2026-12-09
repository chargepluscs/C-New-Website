import { z } from 'zod'

import { normalizePhone, PHONE_COUNTRIES, toAsciiDigits } from './phone'

/**
 * Field rules shared by every form schema, used in the browser (react-hook-form) and again on
 * the server. Error messages are keys into the "Forms.errors" messages, so they show in the
 * visitor's language.
 */
export type ErrorKey = 'required' | 'email' | 'phone' | 'tooShort' | 'tooLong' | 'choice'

const required = (max: number) =>
  z
    .string({ error: 'required' })
    .trim()
    .min(1, { error: 'required' })
    .max(max, { error: 'tooLong' })

export const f = {
  name: () => required(100).min(2, { error: 'tooShort' }),
  company: () => required(150),
  optionalText: (max = 150) => z.string().trim().max(max, { error: 'tooLong' }).optional().default(''),
  email: () =>
    z
      .string({ error: 'required' })
      .trim()
      .min(1, { error: 'required' })
      .max(254, { error: 'tooLong' })
      .transform((v) => toAsciiDigits(v).toLowerCase())
      .pipe(z.email({ error: 'email' })),
  phoneCountry: () =>
    z.enum(PHONE_COUNTRIES.map((c) => c.code) as ['EG', 'SA', 'AE'], { error: 'choice' }).default('EG'),
  /** Raw phone text; checked together with phoneCountry by withPhone(). */
  phone: () => required(32),
  message: (min = 1, max = 3000) =>
    z
      .string({ error: 'required' })
      .trim()
      .min(min, { error: min > 1 ? 'tooShort' : 'required' })
      .max(max, { error: 'tooLong' }),
  optionalMessage: (max = 1000) => z.string().trim().max(max, { error: 'tooLong' }).optional().default(''),
}

/**
 * Checks `phone` against `phoneCountry` and replaces it with the international format. Add it
 * last on an object schema that has both fields.
 */
export function withPhone<T extends z.ZodObject<{ phone: z.ZodType<string>; phoneCountry: z.ZodType<'EG' | 'SA' | 'AE'> }>>(
  schema: T,
) {
  return schema.transform((data, ctx) => {
    const d = data as { phone: string; phoneCountry: 'EG' | 'SA' | 'AE' }
    const phone = normalizePhone(d.phone, d.phoneCountry)
    if (!phone) {
      ctx.addIssue({ code: 'custom', path: ['phone'], message: 'phone' })
      return z.NEVER
    }
    return { ...data, phone }
  })
}
