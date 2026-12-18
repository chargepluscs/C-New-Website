import { describe, expect, it } from 'vitest'

import { META_DESC_MAX, META_TITLE_MAX, metaDescription, metaTitle, ownProductMeta } from '@/old-site/copy'
import { parseLaptop } from '@/old-site/laptops'
import { planProducts, planRedirects, productImages } from '@/old-site/plan'
import { articleHtml, planPartnerPost, planSfa, splitStory } from '@/old-site/stories'
import { parseAllSurveillance } from '@/old-site/surveillance'
import type { OldSite } from '@/old-site/types'

import sample from '../fixtures/old-site-sample.json'

/**
 * The old-site import's parsers and text builders (docs/OLD_SITE_MIGRATION.md), on real rows
 * from the old database. Pure functions: no Payload, no database.
 */
const data = sample as unknown as OldSite
const product = (id: number) => data.products.find((p) => p.id === id)!
const plans = planProducts(data, { existingSlugs: new Set(['dell-latitude-5400']) })
const planOf = (id: number) => plans.find((p) => p.oldIds.includes(id))!

describe('old-site parsers', () => {
  it('reads a laptop from its headline and spec table', () => {
    const s = parseLaptop(product(7))
    expect(s).toMatchObject({ brand: 'Dell', model: 'Latitude 5410', cpu: 'Intel Core i5-10310U', cpuFamily: 'core-i5', ramGb: 8, storageGb: 256, screenInch: 14 })
  })

  it('reads cameras and recorders from the model code and feature text', () => {
    const s = parseAllSurveillance(data.products.filter((p) => p.category_id === 6))
    expect(s.get(25)).toMatchObject({ kind: 'camera', tech: 'analog', form: 'turret', mp: 2, lens: '2.8 mm' })
    expect(s.get(98)).toMatchObject({ kind: 'camera', tech: 'ip', form: 'dome', motorized: true, ipRating: 'IP67' })
    expect(s.get(147)).toMatchObject({ kind: 'recorder', recorderType: 'NVR', channels: 8, poePorts: 8 })
    expect(s.get(142)).toMatchObject({ kind: 'accessory', model: 'KB-1100' })
  })
})

describe('old-site product plan', () => {
  it('gives every product a unique slug and title', () => {
    const slugs = plans.map((p) => p.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    expect(new Set(plans.map((p) => p.copy.title.en)).size).toBe(plans.length)
  })

  it('tells same-model laptops apart by CPU, and keeps the seeded one by its own slug', () => {
    expect(planOf(9).copy.title.en).toBe('Dell Latitude 5420 (Core i5-1135G7)')
    expect(planOf(10).copy.title.en).toBe('Dell Latitude 5420 (Core i7-1165G7)')
    expect(planOf(15)).toMatchObject({ slug: 'dell-latitude-5400', existing: true })
    expect(planOf(165).slug).toBe('dell-latitude-5400-core-i7-8365u')
  })

  it('imports a camera listed twice once, with both old ids', () => {
    expect(planOf(36)).toBe(planOf(37))
    expect(planOf(36).oldIds).toEqual([36, 37])
  })

  it('sets condition, category and brand', () => {
    expect(planOf(7)).toMatchObject({ category: 'laptops', condition: 'used', brand: 'Dell' })
    expect(planOf(25)).toMatchObject({ category: 'cameras', condition: 'new', brand: 'Uniview', slug: 'uniview-uac-132-f28' })
    expect(planOf(147).category).toBe('recorders')
    expect(planOf(142).category).toBe('surveillance')
  })

  it('finds gallery images in the product folder and skips the default image', () => {
    const imgs = productImages(product(7), data)
    expect(imgs[0]).toBe(product(7).image)
    expect(imgs.slice(1).every((f) => f.startsWith('7/'))).toBe(true)
    expect(plans.flatMap((p) => p.images)).not.toContain('default-image.png')
  })

  it('writes every text in both languages, within the meta limits, without competitor links', () => {
    for (const p of plans) {
      const c = p.copy
      for (const l of ['en', 'ar'] as const) {
        expect(c.title[l], p.slug).toBeTruthy()
        expect(c.summary[l], p.slug).toBeTruthy()
        expect(c.alt[l], p.slug).toBeTruthy()
        expect(c.metaTitle[l].length, c.metaTitle[l]).toBeLessThanOrEqual(META_TITLE_MAX)
        expect(c.metaTitle[l].endsWith(' | Charge+'), c.metaTitle[l]).toBe(true)
        expect(c.metaDescription[l].length, c.metaDescription[l]).toBeLessThanOrEqual(META_DESC_MAX)
        expect(JSON.stringify(c), p.slug).not.toMatch(/alsahaba/i)
      }
      expect(c.summary.ar, p.slug).toMatch(/[\u0600-\u06FF]/)
    }
  })

  it('fills the required specs of each category template', () => {
    expect(planOf(7).copy.specs.map((r) => r.key)).toEqual(expect.arrayContaining(['cpu-family', 'processor', 'memory']))
    expect(planOf(25).copy.specs.map((r) => r.key)).toContain('resolution')
    expect(planOf(147).copy.specs.map((r) => r.key)).toContain('channels')
    // Extra rows carry their own label in both languages.
    for (const r of plans.flatMap((p) => p.copy.specs).filter((r) => !r.key)) expect(r.label?.ar).toBeTruthy()
  })
})

describe('old-site meta texts', () => {
  it('adds the brand and stops adding parts before 60 characters', () => {
    const t = metaTitle('Used Dell Latitude 5410', ['Core i5-10310U', '8GB RAM', '256GB SSD'])
    expect(t).toBe('Used Dell Latitude 5410 – Core i5-10310U, 8GB RAM | Charge+')
  })

  it('uses the first wording that fits before cutting one', () => {
    expect(metaDescription('x'.repeat(200), 'short enough')).toBe('short enough')
    expect(metaDescription('a '.repeat(100)).length).toBeLessThanOrEqual(META_DESC_MAX)
  })

  it('describes a seeded product by its own specs', () => {
    const p = { title: 'Dell Latitude 5400', condition: 'used', specs: [{ key: 'processor', value: 'Intel Core i5-8265U' }, { key: 'memory', value: '8' }] }
    const m = ownProductMeta(p, p)
    expect(m.title.en).toBe('Used Dell Latitude 5400 – Core i5-8265U, 8GB RAM | Charge+')
    expect(m.description.ar).toContain('Intel Core i5-8265U')
  })
})

describe('old-site blog', () => {
  it('turns the partner announcement into a post with demoted headings', () => {
    const post = planPartnerPost(data)!
    expect(post.slug).toBe('official-partner-kaspersky-fortinet-hikvision')
    expect(post.bodyHtml.en).not.toMatch(/<h1/i)
    expect(post.bodyHtml.ar).toMatch(/[\u0600-\u06FF]/)
    expect(post.metaDescription.en.length).toBeLessThanOrEqual(META_DESC_MAX)
    expect(articleHtml('<h1>A</h1><h2>B</h2><a href="https://x">link</a>')).toBe('<h2>A</h2><h3>B</h3>link')
  })

  it('splits the SFA story into challenge, solution and results', () => {
    const sfa = planSfa(data)!
    expect(sfa.challengeHtml).toMatch(/shared hosting/)
    expect(sfa.solutionHtml).not.toMatch(/docs\.google\.com/)
    expect(sfa.resultsHtml).toMatch(/What This Project Proves/)
    for (const part of [sfa.challengeHtml, sfa.solutionHtml, sfa.resultsHtml]) expect(part).not.toMatch(/The Challenge|The Solution|Results &/)
  })
})

describe('old-site full stories', () => {
  it('splits a story file into its three sections', () => {
    const parts = splitStory('<!-- challenge -->\n<p>A</p>\n<!-- solution --><h3>B</h3><p>b</p>\n<!-- results -->\n<ul><li>C</li></ul>\n')
    expect(parts).toEqual({ challenge: '<p>A</p>', solution: '<h3>B</h3><p>b</p>', results: '<ul><li>C</li></ul>' })
    expect(() => splitStory('<!-- challenge --><p>A</p><!-- results --><p>C</p>')).toThrow(/solution/)
  })
})

describe('old-site redirects', () => {
  const redirects = planRedirects(plans)
  it('covers every old product id in both languages, once', () => {
    const froms = redirects.map((r) => r.from)
    expect(new Set(froms).size).toBe(froms.length)
    for (const p of data.products) for (const l of ['en', 'ar']) expect(froms).toContain(`/${l}/products/details/${p.id}`)
  })

  it('sends old services, stories and list pages to their new pages', () => {
    const to = (from: string) => redirects.find((r) => r.from === from)?.to
    expect(to('/en/services/details/5')).toEqual({ collection: 'services', slug: 'surveillance' })
    expect(to('/ar/blogs/details/13')).toEqual({ collection: 'posts', slug: 'official-partner-kaspersky-fortinet-hikvision' })
    expect(to('/ar/blogs/details/14')).toEqual({ url: '/ar/case-studies' })
    expect(to('/en/portfolio')).toEqual({ url: '/en/case-studies' })
  })
})
