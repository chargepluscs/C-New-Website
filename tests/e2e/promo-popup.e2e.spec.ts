import { expect, type Page, test } from '@playwright/test'

import { adminToken, BASE, ensureAdmin } from '../helpers/admin-api'

/** Settings → Promotion popup. Off by default; the spec leaves it off. */
const ADMIN = 'e2e-promo@chargepluscs.test'
const popup = (page: Page) => page.locator('[data-promo-popup]')

test.describe.serial('Promotion popup', () => {
  let token: string
  let service: { id: number; slug: string }

  test.beforeAll(async ({ request }) => {
    await ensureAdmin(ADMIN)
    token = await adminToken(request, ADMIN)
    service = (await (await request.get(`${BASE}/api/services?limit=1&depth=0`)).json()).docs[0]
  })

  const save = (
    request: Parameters<typeof adminToken>[0],
    data: Record<string, unknown>,
    locale = 'en',
  ) =>
    request.post(`${BASE}/api/globals/promo-popup?locale=${locale}`, {
      headers: { Authorization: `JWT ${token}` },
      data,
    })

  test.afterAll(async ({ request }) => {
    await save(request, { enabled: false })
  })

  test('cannot be switched on without a link target', async ({ request }) => {
    const res = await save(request, {
      enabled: true,
      title: 'Winter offer',
      linkType: 'reference',
      reference: null,
    })
    expect(res.status()).toBe(400)
  })

  test('can be switched on in both languages', async ({ request }) => {
    const en = await save(request, {
      enabled: true,
      title: 'Winter offer',
      linkType: 'reference',
      reference: { relationTo: 'services', value: service.id },
      buttonLabel: 'See the offer',
    })
    expect(en.status()).toBe(200)
    const ar = await save(request, { title: 'عرض الشتاء', buttonLabel: 'شاهد العرض' }, 'ar')
    expect(ar.status()).toBe(200)
  })

  for (const [locale, title] of [
    ['en', 'Winter offer'],
    ['ar', 'عرض الشتاء'],
  ]) {
    test(`on (${locale}): shows once per visit`, async ({ page }) => {
      await page.goto(`${BASE}/${locale}`)
      await expect(popup(page)).toBeVisible()
      await expect(popup(page).locator('h2')).toHaveText(title)
      await page.keyboard.press('Escape')
      await expect(popup(page)).toBeHidden()
      await page.reload()
      await page.waitForTimeout(2500)
      await expect(popup(page)).toBeHidden()
    })

    test(`on (${locale}): the button opens the service page`, async ({ page }) => {
      await page.goto(`${BASE}/${locale}`)
      await popup(page).locator('a').click()
      await page.waitForURL(`${BASE}/${locale}/services/${service.slug}`)
      await expect(popup(page)).toBeHidden()
    })
  }

  test('New Year design: moves, and stays still for reduced motion', async ({ browser, request }) => {
    expect((await save(request, { design: 'new-year' })).status()).toBe(200)
    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
      const context = await browser.newContext({ reducedMotion })
      const page = await context.newPage()
      await page.goto(`${BASE}/ar`)
      await expect(popup(page)).toBeVisible()
      await expect(popup(page).locator('h2')).toHaveText('عرض الشتاء')
      const picture = () => popup(page).locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())
      await page.waitForTimeout(2000)
      const first = await picture()
      await page.waitForTimeout(500)
      expect((await picture()) === first).toBe(reducedMotion === 'reduce')
      await context.close()
    }
    expect((await save(request, { design: 'standard' })).status()).toBe(200)
  })

  test('off: gone from the site', async ({ page, request }) => {
    expect((await save(request, { enabled: false })).status()).toBe(200)
    await page.goto(`${BASE}/en`)
    await expect(page.locator('footer')).toBeVisible()
    await expect(popup(page)).toHaveCount(0)
  })
})
