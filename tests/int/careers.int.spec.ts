import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import sitemap from '@/app/sitemap'
import config from '@/payload.config'

/**
 * §8.1 G: the careers page is in the sitemap only while SiteSettings → "Show careers page" is on.
 * The seeded careers page is a placeholder (never in the sitemap), so the test publishes it as
 * real content for the duration and puts everything back afterwards.
 */
let payload: Payload
let careers: { id: number; isPlaceholder?: boolean | null } | undefined
let showCareers: boolean | null | undefined
const ctx = { disableRevalidate: true }

const urls = async () => (await sitemap()).map((e) => e.url)

describe('Careers switch and the sitemap', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    showCareers = (await payload.findGlobal({ slug: 'site-settings' })).showCareers
    careers = (
      await payload.find({ collection: 'pages', where: { slug: { equals: 'careers' } }, limit: 1 })
    ).docs[0]
    if (careers) {
      await payload.update({ collection: 'pages', id: careers.id, data: { isPlaceholder: false }, context: ctx })
    }
  })

  afterAll(async () => {
    await payload.updateGlobal({ slug: 'site-settings', data: { showCareers }, context: ctx })
    if (careers) {
      await payload.update({
        collection: 'pages',
        id: careers.id,
        data: { isPlaceholder: careers.isPlaceholder },
        context: ctx,
      })
    }
  })

  it('leaves /careers out while the switch is off and lists it when on', async () => {
    expect(careers, 'seeded careers page').toBeDefined()
    await payload.updateGlobal({ slug: 'site-settings', data: { showCareers: false }, context: ctx })
    expect((await urls()).some((u) => u.includes('/careers'))).toBe(false)

    await payload.updateGlobal({ slug: 'site-settings', data: { showCareers: true }, context: ctx })
    const on = await urls()
    expect(on.some((u) => u.endsWith('/en/careers'))).toBe(true)
    expect(on.some((u) => u.endsWith('/ar/careers'))).toBe(true)
  })
})
