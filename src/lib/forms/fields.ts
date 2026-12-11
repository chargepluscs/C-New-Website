import { z } from 'zod'

import { GOVERNORATES } from './egypt'
import { normalizePhone, toAsciiDigits } from './phone'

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
  /** Raw phone text; checked and put in international format by withPhone(). */
  phone: () => required(32),
  message: (min = 1, max = 3000) =>
    z
      .string({ error: 'required' })
      .trim()
      .min(min, { error: min > 1 ? 'tooShort' : 'required' })
      .max(max, { error: 'tooLong' }),
  /** Governorate/city (Egypt), optional: '' when not chosen. */
  governorate: () => z.union([z.enum(GOVERNORATES), z.literal('')], { error: 'choice' }).default(''),
  /** One of a fixed list; '' (not chosen) only when optional. */
  choice: <const V extends readonly [string, ...string[]]>(values: V) =>
    z.enum(values, { error: 'choice' }),
  optionalChoice: <const V extends readonly [string, ...string[]]>(values: V) =>
    z.union([z.enum(values), z.literal('')], { error: 'choice' }).default(''),
  optionalMessage: (max = 1000) => z.string().trim().max(max, { error: 'tooLong' }).optional().default(''),
}

/**
 * Checks `phone` (Egyptian by default, or any number typed with its +code) and replaces it with
 * the international format. Add it last on an object schema that has a `phone` field.
 */
export function withPhone<T extends z.ZodObject<{ phone: z.ZodType<string> }>>(schema: T) {
  return schema.transform((data, ctx) => {
    const phone = normalizePhone((data as { phone: string }).phone)
    if (!phone) {
      ctx.addIssue({ code: 'custom', path: ['phone'], message: 'phone' })
      return z.NEVER
    }
    return { ...data, phone }
  })
}
