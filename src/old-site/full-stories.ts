/**
 * Puts the old site's full success-story texts back into the case studies.
 *
 * The first import kept the short rewritten case studies; the old blog had much longer stories
 * (600–1,100 words each). This writes, for each story:
 * - challenge / solution / results from `data/old-site/stories/<slug>.<locale>.html` (EN taken
 *   from the old site; AR from the old site for Holoul Al Bayan, translated for the others, as
 *   the old Arabic was a copy of the English or placeholder text).
 * The old stories' Google Slides decks are not carried over. Title, summary, metrics and cover are
 * left as they are. SFA (a draft) keeps its text, minus the Slides link the first import appended
 * to its solution.
 *
 *   npm run old-site:stories -- [--dry-run]
 *
 * Safe to run again: it writes the same content each time (and overwrites admin edits to those
 * three sections of these five case studies).
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { JSDOM } from 'jsdom'
import { getPayload } from 'payload'
import { convertHTMLToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'

import config from '../payload.config'
import { CASE_STUDY_SLUGS, SFA_SLUG } from './plan'
import { SECTIONS, splitStory } from './stories'

const ctx = { disableRevalidate: true }
const DIR = path.resolve('data/old-site/stories')
type Bi = { en: string; ar: string }
type Facts = { summary?: Bi; metric?: Bi; metricLabel?: Bi; detail?: Bi; metrics?: Record<number, { value: Bi; label: Bi }> }

/**
 * The short card texts written for the new site disagreed with the full stories in places
 * (Euronox: outdoor sites linked to the head office, no Dubai office; Holoul: 6th of October instead of Riyadh; Evaco: all 77
 * cameras "installed in 10 days" and a 30-day retention the story never mentions). Corrected here
 * from the stories. The meta description is replaced only while it still equals the old summary.
 */
const FACTS: Record<string, Facts> = {
  // RMG's savings are shown as a percentage, not money, for client confidentiality (2026-12-17).
  rmg: {
    metric: { en: '73%', ar: '73%' },
    metricLabel: { en: 'lower IT cost than an in-house hire', ar: 'تكلفة تقنية أقل من تعيين موظف داخلي' },
  },
  evaco: {
    summary: {
      en: 'Evaco brought 77 IP cameras across five plant zones onto one platform, adding 45 new ones in ten days, with remote viewing for management.',
      ar: 'جمعت Evaco عدد 77 كاميرا IP في مناطق المصنع الخمس على منصة واحدة، بإضافة 45 كاميرا جديدة خلال عشرة أيام، مع مشاهدة عن بُعد للإدارة.',
    },
    metricLabel: { en: 'IP cameras on one platform, 45 added in 10 days', ar: 'كاميرا IP على منصة واحدة، منها 45 جديدة خلال 10 أيام' },
    metrics: { 1: { value: { en: '3', ar: '3' }, label: { en: 'control stations, live at once', ar: 'محطات تحكم تعمل في الوقت نفسه' } } },
  },
  euronox: {
    summary: {
      en: 'Euronox went from no network, firewall or IT support to a secure, fully managed setup, with every outdoor site connected to its head office, in under ten days.',
      ar: 'انتقلت Euronox من غياب الشبكة وجدار الحماية والدعم الفني إلى بنية آمنة ومُدارة بالكامل، تربط كل مواقعها الخارجية بالمقر الرئيسي، في أقل من عشرة أيام.',
    },
    metricLabel: { en: 'from no IT at all to a fully managed setup', ar: 'من لا شيء إلى بنية تقنية مُدارة بالكامل' },
    detail: { en: 'Network · servers · VPN · backup', ar: 'شبكة · خوادم · VPN · نسخ احتياطي' },
    metrics: { 0: { value: { en: '1', ar: '1' }, label: { en: 'network linking every outdoor site to head office', ar: 'شبكة تربط كل المواقع الخارجية بالمقر الرئيسي' } }, 1: { value: { en: '99%+', ar: '99%+' }, label: { en: 'network uptime since go-live', ar: 'نسبة تشغيل الشبكة منذ التسليم' } } },
  },
  'holoul-al-bayan': {
    summary: {
      en: 'Holoul Al Bayan went from an empty office to a 25-seat call center in Cairo, linked to its Riyadh branch, in ten days.',
      ar: 'انتقلت حلول البيان من مكتب فارغ إلى مركز اتصال بـ 25 مقعدًا في القاهرة، مربوط بفرعها في الرياض، خلال عشرة أيام.',
    },
    metricLabel: { en: 'live in Cairo, linked to Riyadh, in 10 days', ar: 'تعمل في القاهرة ومربوطة بالرياض خلال 10 أيام' },
    detail: { en: 'Cabling · workstations · VPN · cameras', ar: 'كابلات · محطات عمل · VPN · كاميرات' },
    metrics: { 0: { value: { en: '2', ar: '2' }, label: { en: 'countries, one network', ar: 'دولتان وشبكة واحدة' } } },
  },
}

type Lexical = { root: { children: { type: string; children?: { type: string; url?: string; fields?: { url?: string } }[] }[] } }

async function main() {
  const dryRun = process.argv.includes('--dry-run')
  const payload = await getPayload({ config })
  const editorConfig = await editorConfigFactory.default({ config: payload.config })
  const toRichText = (html: string) => convertHTMLToLexical({ editorConfig, html, JSDOM })
  const log = (m: string) => payload.logger.info(`[stories] ${dryRun ? '(dry run) ' : ''}${m}`)
  const words = (html: string) => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length

  for (const slug of Object.values(CASE_STUDY_SLUGS)) {
    const doc = (await payload.find({ collection: 'case-studies', where: { slug: { equals: slug } }, limit: 1, depth: 0, draft: true } as never)).docs[0] as { id: number; _status?: string } | undefined
    if (!doc) {
      log(`${slug}: no case study with this slug, skipped`)
      continue
    }
    for (const locale of ['en', 'ar'] as const) {
      const parts = splitStory(await readFile(path.join(DIR, `${slug}.${locale}.html`), 'utf8'))
      log(`${slug} ${locale}: ${SECTIONS.map((s) => `${s} ${words(parts[s])} words`).join(', ')}${FACTS[slug] ? ', card texts corrected' : ''}`)
      if (dryRun) continue
      const facts = FACTS[slug]
      const extra: Record<string, unknown> = {}
      if (facts) {
        const cur = (await payload.findByID({ collection: 'case-studies', id: doc.id, locale, fallbackLocale: false, depth: 0, draft: true } as never)) as unknown as {
          summary?: string | null
          meta?: { title?: string | null; description?: string | null; image?: unknown }
          metrics?: { id: string; value: string; label: string }[]
        }
        if (facts.summary) {
          extra.summary = facts.summary[locale]
          if (cur.meta?.description === cur.summary) extra.meta = { ...cur.meta, description: facts.summary[locale] }
        }
        if (facts.metric) extra.metric = facts.metric[locale]
        if (facts.metricLabel) extra.metricLabel = facts.metricLabel[locale]
        if (facts.detail) extra.detail = facts.detail[locale]
        if (facts.metrics && cur.metrics)
          extra.metrics = cur.metrics.map((m, i) => (facts.metrics![i] ? { id: m.id, value: facts.metrics![i].value[locale], label: facts.metrics![i].label[locale] } : m))
      }
      await payload.update({
        collection: 'case-studies',
        id: doc.id,
        locale,
        data: {
          challenge: toRichText(parts.challenge),
          solution: toRichText(parts.solution),
          results: toRichText(parts.results),
          ...extra,
          _status: doc._status ?? 'published',
        },
        context: ctx,
      } as never)
    }
  }

  // SFA: keep its text, drop the Slides deck link at the end of the solution.
  const sfa = (await payload.find({ collection: 'case-studies', where: { slug: { equals: SFA_SLUG } }, limit: 1, depth: 0, draft: true, locale: 'en' } as never)).docs[0] as { id: number; solution?: Lexical | null } | undefined
  if (sfa) {
    const isDeckLink = (n: Lexical['root']['children'][number]) =>
      n.type === 'paragraph' && n.children?.length === 1 && n.children[0].type === 'link' && /docs\.google\.com\/presentation/.test(n.children[0].fields?.url ?? n.children[0].url ?? '')
    const solution = sfa.solution ? { ...sfa.solution, root: { ...sfa.solution.root, children: sfa.solution.root.children.filter((n) => !isDeckLink(n)) } } : sfa.solution
    const removed = solution?.root.children.length !== sfa.solution?.root.children.length
    log(`${SFA_SLUG}: ${removed ? 'deck link removed from the solution' : 'no deck link'}`)
    if (removed && !dryRun)
      await payload.update({ collection: 'case-studies', id: sfa.id, locale: 'en', draft: true, data: { solution, _status: 'draft' }, context: ctx } as never)
  }
  log('done')
  process.exit(0)
}

try {
  await main()
} catch (err) {
  console.error(err)
  process.exit(1)
}
