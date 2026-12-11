import { parsePhoneNumberFromString } from 'libphonenumber-js'

/**
 * Phone numbers (§12.2 Stage 9: Egypt only). Numbers are read as Egyptian (+20) mobiles or
 * landlines; a number typed with its own "+country" code (or 00) is accepted as that country's,
 * so clients abroad can still reach us.
 */
export const DEFAULT_COUNTRY = 'EG' as const
export const DEFAULT_DIAL = '+20'

/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits to ASCII. */
export function toAsciiDigits(s: string): string {
  return s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
}

/** A valid phone number in international (E.164) format, or null. */
export function normalizePhone(raw: string): string | null {
  const cleaned = toAsciiDigits(raw).trim().replace(/^00/, '+')
  if (!cleaned || cleaned.length > 32) return null
  const parsed = parsePhoneNumberFromString(cleaned, DEFAULT_COUNTRY)
  return parsed?.isValid() ? parsed.number : null
}
