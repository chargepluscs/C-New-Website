/**
 * Text helpers for the old-site import: HTML → clean text lines, link stripping, slugs, and
 * length limits for meta texts. Pure functions (unit-tested in tests/int/old-site.int.spec.ts).
 */
import { decodeHTML } from 'entities'

/** Decode HTML entities (&amp;, &deg;, &rsquo;, …) and normalise spaces. */
export const decode = (s: string): string =>
  decodeHTML(s ?? '')
    .replace(/ /g, ' ')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')

/** One line: tags removed, entities decoded, whitespace collapsed. */
export const plain = (html: string | null | undefined): string =>
  decode((html ?? '').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()

/**
 * HTML → text lines: one per paragraph, list item, table row or <br>. Old feature lists also
 * glue items together with "•" or "* ", so those split lines too.
 */
export function htmlToLines(html: string | null | undefined): string[] {
  const text = decode(
    (html ?? '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|li|div|tr|h[1-6]|ul|ol|table)>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
  return text
    .split('\n')
    .flatMap((l) => l.split(/\s*•\s*|\*\s+(?=[A-Z0-9])|\*(?=[A-Z][a-z])/))
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

/** Every <a href> pointing at `host` (the competitor shop the old texts were copied from). */
export const countLinks = (html: string | null | undefined, host: string): number =>
  ((html ?? '').match(new RegExp(`<a\\b[^>]*href=["'][^"']*${host.replace(/\./g, '\\.')}`, 'gi')) ?? []).length

/** Remove every link but keep its text; also drops inline styles, classes and font spans. */
export function cleanHtml(html: string | null | undefined): string {
  return (html ?? '')
    .replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, '$1')
    .replace(/\s(style|class|align|dir|rel|target)=("[^"]*"|'[^']*')/gi, '')
    .replace(/<\/?span[^>]*>/gi, '')
}

export function slugify(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Cut to `max` characters at a word boundary (no ellipsis), trimming dangling punctuation. */
export function fit(s: string, max: number): string {
  const t = s.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max + 1)
  const at = cut.lastIndexOf(' ')
  return (at > max * 0.6 ? cut.slice(0, at) : t.slice(0, max)).replace(/[\s,;:–—\-·|(]+$/, '')
}

/** "8" → "8", "8.0" → "8", "1000" GB → "1 TB" style helpers for numbers in text. */
export const num = (s: string | number | null | undefined): number | null => {
  const m = String(s ?? '').replace(',', '.').match(/\d+(\.\d+)?/)
  return m ? Number(m[0]) : null
}

/** Arabic-friendly join: "a، b و c". */
export const joinAr = (parts: string[]): string =>
  parts.length <= 1 ? (parts[0] ?? '') : `${parts.slice(0, -1).join('، ')} و${parts[parts.length - 1]}`

export const joinEn = (parts: string[]): string =>
  parts.length <= 1 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
