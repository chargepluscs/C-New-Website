/**
 * Search text normalizer shared by every client-side search box (§8.1 F). Arabic spellings that
 * people type interchangeably match each other:
 * - أ إ آ ٱ → ا, ة → ه, ى → ي (and ؤ → و, ئ → ي)
 * - short vowels (tashkeel) and the tatweel ـ are dropped
 * - Arabic-Indic and Persian digits become 0-9
 * Latin text is lower-cased and accents are removed (é → e). Whitespace is collapsed.
 */
const ARABIC_INDIC = /[٠-٩]/g
const PERSIAN = /[۰-۹]/g
const TASHKEEL = /[ً-ٰٟـ]/g

export function normalizeSearch(input: string | null | undefined): string {
  return String(input ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // Latin accents (after NFKD)
    .normalize('NFC')
    .replace(ARABIC_INDIC, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(PERSIAN, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(TASHKEEL, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Every word of the query appears somewhere in the (normalized) text, in any order. */
export function matchesSearch(normalizedText: string, query: string): boolean {
  const words = normalizeSearch(query).split(' ').filter(Boolean)
  return words.every((w) => normalizedText.includes(w))
}
