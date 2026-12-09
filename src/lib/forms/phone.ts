import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js'

/** Countries offered in the phone field; Egypt is the default. */
export const PHONE_COUNTRIES = [
  { code: 'EG', dial: '+20' },
  { code: 'SA', dial: '+966' },
  { code: 'AE', dial: '+971' },
] as const satisfies readonly { code: CountryCode; dial: string }[]

export type PhoneCountry = (typeof PHONE_COUNTRIES)[number]['code']

/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits to ASCII. */
export function toAsciiDigits(s: string): string {
  return s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
}

/**
 * A valid phone number in international (E.164) format, or null. A number typed with its own
 * "+country" prefix (or 00) wins over the selected country.
 */
export function normalizePhone(raw: string, country: PhoneCountry = 'EG'): string | null {
  const cleaned = toAsciiDigits(raw).trim().replace(/^00/, '+')
  if (!cleaned || cleaned.length > 32) return null
  const parsed = parsePhoneNumberFromString(cleaned, country)
  return parsed?.isValid() ? parsed.number : null
}
