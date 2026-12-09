import { expect, test } from '@playwright/test'

import { adminToken, BASE, ensureAdmin, updateSiteSettings } from '../helpers/admin-api'

/** SiteSettings → "Show careers page" (§8.1 G). Off by default; the spec leaves it off. */
const ADMIN = 'e2e-careers@chargepluscs.test'

test.describe.serial('Careers switch', () => {
  let token: string

  test.beforeAll(async ({ request }) => {
    await ensureAdmin(ADMIN)
    token = await adminToken(request, ADMIN)
  })

  test.afterAll(async ({ request }) => {
    await updateSiteSettings(request, token, { showCareers: false })
  })

  // The sitemap side is covered by tests/int/careers.int.spec.ts (seeded pages are placeholders,
  // which the sitemap always leaves out).
  test('off: no links and a 404', async ({ page, request }) => {
    await updateSiteSettings(request, token, { showCareers: false })
    for (const locale of ['en', 'ar']) {
      const res = await page.goto(`${BASE}/${locale}/careers`)
      expect(res?.status()).toBe(404)
      await page.goto(`${BASE}/${locale}/about`)
      await expect(page.locator('footer')).toBeVisible()
      await expect(page.locator('a[href*="/careers"]')).toHaveCount(0)
    }
  })

  test('on: the page and its links come back', async ({ page, request }) => {
    await updateSiteSettings(request, token, { showCareers: true })
    for (const locale of ['en', 'ar']) {
      const res = await page.goto(`${BASE}/${locale}/careers`)
      expect(res?.status()).toBe(200)
      await expect(page.locator('h1')).toBeVisible()
      await expect(page.locator(`footer a[href="/${locale}/careers"]`)).toHaveCount(1)
      await expect(page.locator('#open-roles')).toBeVisible()
    }
  })
})
