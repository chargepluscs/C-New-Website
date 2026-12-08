/** Optional section-heading overrides stored on a block. */
export type HeaderFields = {
  eyebrow?: string | null
  lead?: string | null
  accent?: string | null
  lede?: string | null
}

type T = ((key: string) => string) & { has: (key: string) => boolean }

/**
 * Section heading copy: the block's own fields where filled in, otherwise the section's
 * default copy from messages/{locale}.json.
 */
export function headerCopy(block: HeaderFields | null | undefined, t: T) {
  const get = (k: keyof HeaderFields) => block?.[k]?.trim() || (t.has(k) ? t(k) : '')
  return { eyebrow: get('eyebrow'), lead: get('lead'), accent: get('accent'), lede: get('lede') }
}
