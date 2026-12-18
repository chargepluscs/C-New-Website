/**
 * Adds the DPRS content to a database that already has content. Idempotent: anything already
 * there (matched by slug, link or label) is left as is, so admin edits are never overwritten.
 *
 * - /dprs page (published) and its FAQs (topic "dprs")
 * - DPRS spotlight block on the homepage, right after the services grid
 * - "DPRS" menu item after Services, and a footer link after About
 * - Plan comparison: the old "DPRS monitoring" row becomes the first row, "DPRS client portal"
 * - Plan cards: "DPRS client portal included" as the first highlight
 *
 * Arrays are written in English first, then the Arabic values of every row are written back
 * from the Arabic document read beforehand, so no translation is lost.
 */
import type { Payload } from 'payload'

import { dprsFaqs, dprsHighlight, dprsPage, dprsPlanFeature, oldDprsHighlight, oldDprsRowLabel } from './dprs-content'
import { resolve, withIds } from './helpers'

const ctx = { disableRevalidate: true }
type Row = { id?: string | null } & Record<string, unknown>
type Doc = { id: number } & Record<string, unknown>

const DPRS_HREF = '/dprs'
const navLabel = { en: 'DPRS', ar: 'DPRS' }

async function createBi(payload: Payload, collection: 'pages' | 'faqs' | 'plan-features', data: unknown) {
  const created = (await payload.create({
    collection,
    locale: 'en',
    data: { ...(resolve(data, 'en') as object), isPlaceholder: false, generateSlug: false },
    context: ctx,
    depth: 0,
  } as never)) as unknown as Doc
  await payload.update({
    collection,
    id: created.id,
    locale: 'ar',
    data: withIds(resolve(data, 'ar'), created) as never,
    context: ctx,
    depth: 0,
  } as never)
  return created
}

/** Insert a row into an array in both languages; `ar` rows are re-sent so none lose their Arabic. */
function insertRows<T extends Row>(enRows: T[], arRows: T[], at: number, en: T, ar: T) {
  return {
    en: [...enRows.slice(0, at), en, ...enRows.slice(at)],
    ar: (newEn: T[]) =>
      [...arRows.slice(0, at), ar, ...arRows.slice(at)].map((r, i) => ({ ...r, id: newEn[i]?.id })),
  }
}

export async function applyDprs(payload: Payload, log: (m: string) => void = () => {}) {
  /* ---- FAQs */
  let faqsAdded = 0
  for (const f of dprsFaqs) {
    const { totalDocs } = await payload.count({ collection: 'faqs', where: { slug: { equals: f.slug } } })
    if (totalDocs) continue
    await createBi(payload, 'faqs', f)
    faqsAdded++
  }
  log(`DPRS FAQs: ${faqsAdded} added`)

  /* ---- /dprs page */
  const { docs: pageDocs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: dprsPage.slug } },
    draft: true,
    limit: 1,
    depth: 0,
  })
  if (pageDocs.length) log('DPRS page: already there, left as is')
  else {
    await createBi(payload, 'pages', { ...dprsPage, _status: 'published' })
    log('DPRS page: created (/dprs)')
  }

  /* ---- Homepage spotlight */
  const homeFind = { collection: 'pages', where: { slug: { equals: 'home' } }, limit: 1, depth: 0 } as const
  const [homeEn, homeAr] = await Promise.all(
    (['en', 'ar'] as const).map(
      async (locale) => (await payload.find({ ...homeFind, locale } as never)).docs[0] as unknown as Doc | undefined,
    ),
  )
  if (!homeEn || !homeAr) log('homepage: none in the CMS (the default layout already has the spotlight)')
  else {
    const enL = (homeEn.layout ?? []) as Row[]
    if (enL.some((bl) => bl.blockType === 'dprs')) log('homepage: spotlight already there')
    else {
      const svc = enL.findIndex((bl) => bl.blockType === 'services')
      const at = svc >= 0 ? svc + 1 : Math.min(2, enL.length)
      const rows = insertRows(enL, (homeAr.layout ?? []) as Row[], at, { blockType: 'dprs' }, { blockType: 'dprs' })
      const saved = (await payload.update({
        collection: 'pages',
        id: homeEn.id,
        locale: 'en',
        data: { layout: rows.en },
        context: ctx,
        depth: 0,
      } as never)) as unknown as Doc
      await payload.update({
        collection: 'pages',
        id: homeEn.id,
        locale: 'ar',
        data: { layout: rows.ar(saved.layout as Row[]) },
        context: ctx,
        depth: 0,
      } as never)
      log(`homepage: spotlight added as section ${at + 1}`)
    }
  }

  /* ---- Header menu */
  const [hEn, hAr] = await Promise.all(
    (['en', 'ar'] as const).map((locale) => payload.findGlobal({ slug: 'header', locale, depth: 0 })),
  )
  const navEn = (hEn.navItems ?? []) as Row[]
  if (!navEn.length) log('menu: default menu in use (it already lists DPRS)')
  else if (navEn.some((i) => i.href === DPRS_HREF)) log('menu: DPRS already there')
  else {
    const svc = navEn.findIndex((i) => i.href === '/services')
    const at = svc >= 0 ? svc + 1 : 0
    const item = (label: string) => ({ label, href: DPRS_HREF, submenu: 'none' })
    const rows = insertRows(navEn, (hAr.navItems ?? []) as Row[], at, item(navLabel.en), item(navLabel.ar))
    const saved = await payload.updateGlobal({ slug: 'header', locale: 'en', data: { navItems: rows.en } as never, context: ctx })
    await payload.updateGlobal({
      slug: 'header',
      locale: 'ar',
      data: { navItems: rows.ar(saved.navItems as Row[]) } as never,
      context: ctx,
    })
    log('menu: DPRS added after Services')
  }

  /* ---- Footer: first column, after About */
  const [fEn, fAr] = await Promise.all(
    (['en', 'ar'] as const).map((locale) => payload.findGlobal({ slug: 'footer', locale, depth: 0 })),
  )
  const colsEn = (fEn.columns ?? []) as (Row & { links?: Row[] })[]
  const colsAr = (fAr.columns ?? []) as (Row & { links?: Row[] })[]
  const ci = colsEn.findIndex((c) => c.links?.some((l) => l.href === '/about'))
  if (ci < 0) log('footer: no column with About, left as is')
  else if (colsEn.some((c) => c.links?.some((l) => l.href === DPRS_HREF))) log('footer: DPRS already there')
  else {
    const linksEn = colsEn[ci]!.links!
    const at = linksEn.findIndex((l) => l.href === '/about') + 1
    const rows = insertRows(linksEn, colsAr[ci]?.links ?? [], at, { label: navLabel.en, href: DPRS_HREF }, {
      label: navLabel.ar,
      href: DPRS_HREF,
    })
    const enCols = colsEn.map((c, i) => (i === ci ? { ...c, links: rows.en } : c))
    const saved = await payload.updateGlobal({ slug: 'footer', locale: 'en', data: { columns: enCols } as never, context: ctx })
    const savedCols = saved.columns as (Row & { links?: Row[] })[]
    const arCols = colsAr.map((c, i) =>
      i === ci ? { ...c, id: savedCols[i]?.id, links: rows.ar(savedCols[i]!.links!) } : { ...c, id: savedCols[i]?.id },
    )
    await payload.updateGlobal({ slug: 'footer', locale: 'ar', data: { columns: arCols } as never, context: ctx })
    log('footer: DPRS link added after About')
  }

  /* ---- Plans: comparison row + card highlight */
  const plans = (await payload.find({ collection: 'plans', locale: 'en', limit: 50, depth: 0, sort: 'order' })).docs
  if (!plans.length) {
    log('plans: none yet, skipped')
    return
  }
  const existing = await payload.find({
    collection: 'plan-features',
    locale: 'en',
    limit: 1,
    depth: 0,
    where: {
      or: [
        { slug: { equals: dprsPlanFeature.slug } },
        { label: { equals: oldDprsRowLabel } },
        { label: { equals: dprsPlanFeature.label.en } },
      ],
    },
  })
  const row = existing.docs[0]
  if (!row) {
    await createBi(payload, 'plan-features', {
      ...dprsPlanFeature,
      values: plans.map((p) => ({ plan: p.id, availability: 'included' })),
    })
    log('plan table: DPRS row created as the first row')
  } else if (row.label === oldDprsRowLabel) {
    for (const locale of ['en', 'ar'] as const) {
      const { slug, ...data } = resolve(dprsPlanFeature, locale) as Record<string, unknown>
      await payload.update({
        collection: 'plan-features',
        id: row.id,
        locale,
        data: locale === 'en' ? { ...data, slug } : data,
        context: ctx,
        depth: 0,
      } as never)
    }
    log(`plan table: "${oldDprsRowLabel}" is now "${dprsPlanFeature.label.en}", first row`)
  } else log('plan table: DPRS row already there')

  let cards = 0
  for (const p of plans) {
    if (((p.highlights ?? []) as Row[]).some((h) => h.text === dprsHighlight.en)) continue
    const pAr = await payload.findByID({ collection: 'plans', id: p.id, locale: 'ar', depth: 0 })
    // DPRS is in every plan, so drop it from the old Advance+ line.
    const reword = (rows: Row[], [from, to]: readonly [string, string]) =>
      rows.map((h) => (h.text === from ? { ...h, text: to } : h))
    const hiEn = reword((p.highlights ?? []) as Row[], oldDprsHighlight.en)
    const hiAr = reword((pAr.highlights ?? []) as Row[], oldDprsHighlight.ar)
    const rows = insertRows(hiEn, hiAr, 0, { text: dprsHighlight.en }, { text: dprsHighlight.ar })
    const saved = await payload.update({ collection: 'plans', id: p.id, locale: 'en', data: { highlights: rows.en } as never, context: ctx, depth: 0 })
    await payload.update({
      collection: 'plans',
      id: p.id,
      locale: 'ar',
      data: { highlights: rows.ar(saved.highlights as Row[]) } as never,
      context: ctx,
      depth: 0,
    })
    cards++
  }
  log(`plan cards: DPRS highlight added to ${cards}`)
}
