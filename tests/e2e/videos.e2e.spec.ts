import { expect, test } from '@playwright/test'

import { adminToken, BASE, ensureAdmin, updateSiteSettings } from '../helpers/admin-api'

/**
 * YouTube videos (§8.1 D). Needs the seed (YouTube switched on for the Charge+ channel) and the
 * channel feed: live from YouTube or the last good copy in the database.
 */
const ADMIN = 'e2e-videos@chargepluscs.test'

test.describe.serial('Videos', () => {
  let token: string
  let videoId: number | undefined
  let linkedId: number | undefined

  test.beforeAll(async ({ request }) => {
    await ensureAdmin(ADMIN)
    token = await adminToken(request, ADMIN)
    await updateSiteSettings(request, token, { youtube: { enabled: true } })
  })

  test.afterAll(async ({ request }) => {
    await updateSiteSettings(request, token, { youtube: { enabled: true } })
    for (const id of [videoId, linkedId].filter(Boolean)) {
      await request.delete(`${BASE}/api/videos/${id}`, { headers: { Authorization: `JWT ${token}` } })
    }
  })

  for (const locale of ['en', 'ar'] as const) {
    test(`${locale}: /videos lists videos, thumbnail first, player on click`, async ({ page }) => {
      const res = await page.goto(`${BASE}/${locale}/videos`)
      expect(res?.status()).toBe(200)
      await expect(page.locator('h1')).toHaveCount(1)
      const cards = page.locator('main article')
      await expect(cards.first()).toBeVisible()
      await expect(page.locator('main iframe')).toHaveCount(0)
      await expect(cards.first().locator('img')).toHaveAttribute('src', /^https:\/\/i\.ytimg\.com\/vi\//)
      await cards.first().getByRole('button').click()
      await expect(page.locator('main iframe')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}\?autoplay=1/)
      const ld = await page.locator('script[type="application/ld+json"]').allTextContents()
      expect(ld.some((s) => s.includes('"@type":"VideoObject"'))).toBe(true)
    })
  }

  test('homepage shows the latest videos and links to /videos', async ({ page }) => {
    await page.goto(`${BASE}/en`)
    const section = page.locator('section#videos')
    await expect(section).toBeVisible()
    expect(await section.locator('article').count()).toBeLessThanOrEqual(3)
    await expect(section.locator('a[href="/en/videos"]')).toBeVisible()
  })

  test('old /youtube-videos/{id} URLs redirect to /videos', async ({ page }) => {
    await page.goto(`${BASE}/youtube-videos/some-old-id`)
    await expect(page).toHaveURL(`${BASE}/en/videos`)
    await page.goto(`${BASE}/ar/youtube-videos/some-old-id`)
    await expect(page).toHaveURL(`${BASE}/ar/videos`)
  })

  test('a pinned video linked to a service shows first and on that service', async ({ page, request }) => {
    const services = await request.get(`${BASE}/api/services?where[slug][equals]=managed-it&depth=0`)
    const serviceId = (await services.json()).docs[0].id
    const created = await request.post(`${BASE}/api/videos`, {
      headers: { Authorization: `JWT ${token}` },
      data: {
        url: 'https://youtu.be/dQw4w9WgXcQ',
        title: 'E2E pinned video',
        slug: `e2e-pinned-${Date.now()}`,
        pinned: true,
        publishedAt: '2026-01-01T00:00:00.000Z',
        services: [serviceId],
      },
    })
    expect(created.ok()).toBe(true)
    const doc = (await created.json()).doc
    videoId = doc.id
    expect(doc.videoId).toBe('dQw4w9WgXcQ')

    await page.goto(`${BASE}/en/videos`)
    await expect(page.locator('main article').first()).toContainText('E2E pinned video')
    await page.goto(`${BASE}/en/services/managed-it`)
    const related = page.locator('section#videos')
    await expect(related).toContainText('E2E pinned video')

    // A URL that isn't a YouTube video is refused.
    const bad = await request.post(`${BASE}/api/videos`, {
      headers: { Authorization: `JWT ${token}` },
      data: { url: 'https://example.com/video', title: 'Bad', slug: `e2e-bad-${Date.now()}` },
    })
    expect(bad.status()).toBe(400)
  })

  test('a video added by its link alone gets its title from YouTube and shows on /videos', async ({ page, request }) => {
    const created = await request.post(`${BASE}/api/videos`, {
      headers: { Authorization: `JWT ${token}` },
      data: { url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw', slug: `e2e-link-${Date.now()}` },
    })
    expect(created.ok()).toBe(true)
    const doc = (await created.json()).doc
    linkedId = doc.id
    expect(doc.title).toBe('Me at the zoo')
    expect(doc.pinned).toBe(false)
    await page.goto(`${BASE}/en/videos`)
    await expect(page.locator('main article', { hasText: 'Me at the zoo' })).toHaveCount(1)
  })

  test('switched off: no page, no links, no homepage section', async ({ page, request }) => {
    await updateSiteSettings(request, token, { youtube: { enabled: false } })
    for (const locale of ['en', 'ar']) {
      expect((await page.goto(`${BASE}/${locale}/videos`))?.status()).toBe(404)
      await page.goto(`${BASE}/${locale}`)
      await expect(page.locator('footer')).toBeVisible()
      await expect(page.locator('a[href$="/videos"]')).toHaveCount(0)
      await expect(page.locator('section#videos')).toHaveCount(0)
    }
    await updateSiteSettings(request, token, { youtube: { enabled: true } })
    const settings = await (await request.get(`${BASE}/api/globals/site-settings`)).json()
    expect(settings.youtube.channelId).toMatch(/^UC[\w-]{22}$/)
  })
})
