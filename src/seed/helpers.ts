/**
 * Seed helpers: bilingual values, Lexical rich text, and generated placeholder images.
 */
import sharp from 'sharp'

export type Locale = 'en' | 'ar'

/** A value given in both languages; resolved per locale by `resolve`. */
export type Bi<T = string> = { __bi: true; en: T; ar: T }
export const b = <T = string>(en: T, ar: T): Bi<T> => ({ __bi: true, en, ar })

const isBi = (v: unknown): v is Bi<unknown> =>
  typeof v === 'object' && v !== null && (v as { __bi?: boolean }).__bi === true

/** Replace every bilingual leaf with its value for `locale`. Same shape in both languages. */
export function resolve<T>(value: T, locale: Locale): unknown {
  if (isBi(value)) return value[locale]
  if (Array.isArray(value)) return value.map((v) => resolve(v, locale))
  if (value && typeof value === 'object' && !(value instanceof Buffer)) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolve(v, locale)]))
  }
  return value
}

/**
 * Copy array-row and block ids from the saved English document into the Arabic data, so the
 * Arabic update fills the localized fields of the same rows instead of replacing them.
 */
export function withIds(data: unknown, saved: unknown): unknown {
  if (Array.isArray(data)) {
    return data.map((item, i) => {
      const s = Array.isArray(saved) ? saved[i] : undefined
      if (item && typeof item === 'object' && s && typeof s === 'object' && 'id' in s) {
        return { ...(withIds(item, s) as object), id: (s as { id: unknown }).id }
      }
      return item
    })
  }
  if (data && typeof data === 'object') {
    return Object.fromEntries(
      Object.entries(data).map(([k, v]) => [
        k,
        withIds(v, saved && typeof saved === 'object' ? (saved as Record<string, unknown>)[k] : undefined),
      ]),
    )
  }
  return data
}

/* ------------------------------------------------------------------ Lexical rich text */

type RtNode = string | { h2: string } | { h3: string } | { ul: string[] } | { quote: string }

const text = (t: string) => ({
  type: 'text',
  text: t,
  format: 0,
  style: '',
  mode: 'normal',
  detail: 0,
  version: 1,
})

/** Build a Lexical document from paragraphs, headings and bullet lists. */
export function rt(dir: 'ltr' | 'rtl', ...nodes: RtNode[]) {
  const base = { format: '', indent: 0, version: 1, direction: dir }
  const children = nodes.map((n) => {
    if (typeof n === 'string')
      return { ...base, type: 'paragraph', textFormat: 0, textStyle: '', children: [text(n)] }
    if ('h2' in n) return { ...base, type: 'heading', tag: 'h2', children: [text(n.h2)] }
    if ('h3' in n) return { ...base, type: 'heading', tag: 'h3', children: [text(n.h3)] }
    if ('quote' in n) return { ...base, type: 'quote', children: [text(n.quote)] }
    return {
      ...base,
      type: 'list',
      listType: 'bullet',
      tag: 'ul',
      start: 1,
      children: n.ul.map((li, i) => ({ ...base, type: 'listitem', value: i + 1, children: [text(li)] })),
    }
  })
  return { root: { type: 'root', ...base, children } }
}

/** Rich text in both languages. */
export const brt = (en: RtNode[], ar: RtNode[]) => b(rt('ltr', ...en), rt('rtl', ...ar))

/* ------------------------------------------------------------------ Placeholder images */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/**
 * Branded placeholder image (WebP): forest background, "+" grid, a label and a clear
 * "PLACEHOLDER IMAGE" stamp, so nobody mistakes it for a real product photo.
 */
export async function placeholderImage(label: string, variant = 0) {
  const w = 1200
  const h = 900
  const hues = ['#1b3b21', '#0b1d11', '#234d2b', '#146530']
  const bg = hues[variant % hues.length]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs>
    <pattern id="p" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M24 18v12M18 24h12" stroke="#00e070" stroke-opacity=".25" stroke-width="2"/>
    </pattern>
    <radialGradient id="g" cx="${30 + variant * 15}%" cy="35%" r="70%">
      <stop offset="0" stop-color="#22a24a" stop-opacity=".55"/>
      <stop offset="1" stop-color="#22a24a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="${bg}"/>
  <rect width="100%" height="100%" fill="url(#p)"/>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <rect x="300" y="250" width="600" height="400" rx="40" fill="#ffffff" fill-opacity=".08" stroke="#00e070" stroke-opacity=".5" stroke-width="3"/>
  <text x="600" y="430" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="700" fill="#ffffff">${esc(label)}</text>
  <text x="600" y="500" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="28" letter-spacing="6" fill="#00e070">PLACEHOLDER IMAGE</text>
</svg>`
  const data = await sharp(Buffer.from(svg)).webp({ quality: 80 }).toBuffer()
  return data
}
