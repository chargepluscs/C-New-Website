/**
 * The old blog: the partner announcement becomes an Insights post; SFA becomes a draft case
 * study (decision D3). The five other success stories were rewritten in the new site already;
 * only their cover images (and meta texts) are taken. HTML here, converted to rich text on import.
 */
import { metaDescription, metaTitle } from './copy'
import { PARTNER_POST_ID, PARTNER_POST_SLUG, SFA_ID, SFA_SLUG } from './plan'
import { cleanHtml, plain } from './text'
import type { Bi, OldBlog, OldSite } from './types'

/** Old HTML made ready for the editor: links to other shops kept as text, h1 → h2 → h3, no rules. */
export function articleHtml(html: string): string {
  return cleanHtml(html)
    .replace(/<hr\s*\/?>/gi, '')
    .replace(/<(\/?)h2>/gi, '<$1h3>')
    .replace(/<(\/?)h1>/gi, '<$1h2>')
    .replace(/<p>\s*(&nbsp;)?\s*<\/p>/gi, '')
}

/** An old meta description, whole if it fits, else as many of its sentences as fit. */
function oldMeta(text: string | null): string {
  const t = plain(text ?? '')
  const sentences = t.match(/[^.!?|]+[.!?]?/g)?.map((x) => x.trim()).filter(Boolean) ?? []
  const options = sentences.map((_, i) => sentences.slice(0, sentences.length - i).join(' '))
  return metaDescription(t, ...options)
}

const words = (html: string) => plain(html).split(/\s+/).filter(Boolean).length

export type PostPlan = {
  oldId: number
  slug: string
  title: Bi
  excerpt: Bi
  bodyHtml: Bi
  cover: string | null
  publishedAt: string
  readingMinutes: number
  metaTitle: Bi
  metaDescription: Bi
  services: string[]
}

export function planPartnerPost(data: OldSite): PostPlan | null {
  const b = data.blogs.find((x) => x.id === PARTNER_POST_ID)
  if (!b) return null
  const firstPara = (s: string | null) => (s ?? '').split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? ''
  return {
    oldId: b.id,
    slug: PARTNER_POST_SLUG,
    title: { en: plain(b.title), ar: plain(b.title_ar) },
    excerpt: { en: firstPara(b.intro_text), ar: firstPara(b.intro_text_ar) },
    bodyHtml: { en: articleHtml(b.body), ar: articleHtml(b.body_ar) },
    cover: b.image && b.image !== 'default-image.png' ? b.image : null,
    publishedAt: toIso(b.created_at),
    readingMinutes: Math.max(1, Math.round(words(b.body) / 200)),
    // The old site's own meta descriptions for this post are good: kept as they are.
    metaTitle: {
      en: metaTitle('Official Kaspersky, Fortinet & Hikvision Partner', []),
      ar: metaTitle('شريك رسمي لـ Kaspersky وFortinet وHikvision', []),
    },
    metaDescription: { en: oldMeta(b.meta_description), ar: oldMeta(b.meta_description_ar) },
    services: ['cybersecurity', 'network', 'surveillance'],
  }
}

export type CaseStudyPlan = {
  oldId: number
  slug: string
  title: Bi
  client: string
  summary: Bi
  challengeHtml: string
  solutionHtml: string
  resultsHtml: string
  cover: string | null
  publishedAt: string
  metaTitle: Bi
  metaDescription: Bi
  services: string[]
}

/** Splits the SFA story at its "The Challenge" / "The Solution" / "Results & Outcomes" headings. */
export function planSfa(data: OldSite): CaseStudyPlan | null {
  const b = data.blogs.find((x) => x.id === SFA_ID)
  if (!b) return null
  const html = cleanHtml(b.body)
  const marker = (label: string) => new RegExp(`<p>\\s*<strong>\\s*${label}\\s*</strong>\\s*</p>`, 'i')
  const at = (re: RegExp) => html.search(re)
  const c = at(marker('The Challenge'))
  const s = at(marker('The Solution'))
  const r = at(marker('Results (&amp;|&) Outcomes'))
  const part = (from: number, to: number, re: RegExp) => html.slice(from, to).replace(re, '').trim()
  const challenge = part(c, s, marker('The Challenge'))
  const results = part(r, html.length, marker('Results (&amp;|&) Outcomes')).replace(/<p>\s*What This Project Proves\s*<\/p>/i, '<h3>What This Project Proves</h3>')
  const solution = part(s, r, marker('The Solution'))
  const summary = {
    en: 'SFA moved from shared hosting and scattered office IT to one managed setup: a new website, a dedicated server, migrated mail, load-balanced internet lines, central file storage and cameras, all under one support plan.',
    ar: 'انتقلت SFA من استضافة مشتركة وتقنية مكتبية متفرقة إلى منظومة واحدة مُدارة: موقع جديد، وخادم مخصص، ونقل البريد، وموازنة خطوط الإنترنت، وتخزين مركزي للملفات، وكاميرات مراقبة، تحت خطة دعم واحدة.',
  }
  return {
    oldId: b.id,
    slug: SFA_SLUG,
    title: { en: 'SFA: one partner for the website, hosting, network and security', ar: 'SFA: شريك واحد للموقع والاستضافة والشبكة والأمن' },
    client: 'SFA',
    summary,
    challengeHtml: challenge,
    solutionHtml: solution,
    resultsHtml: results,
    cover: b.image && b.image !== 'default-image.png' ? b.image : null,
    publishedAt: toIso(b.created_at),
    metaTitle: { en: metaTitle('SFA case study: website, hosting and office IT', []), ar: metaTitle('دراسة حالة SFA: الموقع والاستضافة وتقنية المكتب', []) },
    metaDescription: { en: metaDescription(summary.en), ar: metaDescription(summary.ar) },
    services: ['managed-it', 'network', 'surveillance'],
  }
}

/** Old success stories whose new case study may still need a cover image. */
export function storyCovers(data: OldSite, ids: number[]): { oldId: number; image: string; blog: OldBlog }[] {
  return ids
    .map((id) => data.blogs.find((b) => b.id === id))
    .filter((b): b is OldBlog => Boolean(b && b.image && b.image !== 'default-image.png'))
    .map((b) => ({ oldId: b.id, image: b.image, blog: b }))
}

export const toIso = (d: string | null | undefined) => (d ? new Date(`${d.replace(' ', 'T')}Z`).toISOString() : new Date().toISOString())

export const SECTIONS = ['challenge', 'solution', 'results'] as const
export type Section = (typeof SECTIONS)[number]

/** A full story file: "<!-- challenge --> … <!-- solution --> … <!-- results --> …" → the three HTML parts. */
export function splitStory(html: string): Record<Section, string> {
  const out = {} as Record<Section, string>
  for (const s of SECTIONS) {
    const m = html.match(new RegExp(`<!--\\s*${s}\\s*-->([\\s\\S]*?)(?=<!--\\s*(?:${SECTIONS.join('|')})\\s*-->|$)`))
    if (!m || !m[1].trim()) throw new Error(`section "${s}" missing`)
    out[s] = m[1].trim()
  }
  return out
}
