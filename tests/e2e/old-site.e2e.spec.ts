import { expect, test } from '@playwright/test'

/**
 * Old site URLs land on their new pages (docs/OLD_SITE_MIGRATION.md). Needs the old-site import
 * in the local database (`npm run old-site:import`); skipped when it hasn't been run.
 */
const BASE = 'http://localhost:3000'

const cases: [from: string, to: string][] = [
  ['/en/products/details/7', '/en/products/dell-latitude-5410-core-i5-10310u'],
  ['/ar/products/details/37', '/ar/products/uniview-uac-b112-af28'],
  ['/en/products/details/15', '/en/products/dell-latitude-5400'],
  ['/en/services/details/5', '/en/services/surveillance'],
  ['/en/blogs/details/13', '/en/insights/official-partner-kaspersky-fortinet-hikvision'],
  ['/ar/blogs/details/14', '/ar/case-studies'],
  ['/en/blogs', '/en/case-studies'],
  ['/ar/portfolio', '/ar/case-studies'],
]

test.describe('old site redirects', () => {
  test.beforeAll(async ({ request }) => {
    const res = await request.get(`${BASE}/en/products/details/7`, { maxRedirects: 0 })
    test.skip(res.status() === 404, 'old-site import not run on this database')
  })

  for (const [from, to] of cases) {
    test(`${from} → ${to}`, async ({ request }) => {
      const res = await request.get(`${BASE}${from}`, { maxRedirects: 0 })
      expect([301, 308]).toContain(res.status())
      expect(new URL(res.headers().location!, BASE).pathname).toBe(to)
      expect((await request.get(`${BASE}${to}`)).status()).toBe(200)
    })
  }

  test('an imported product shows its texts and image alt in Arabic', async ({ page }) => {
    await page.goto(`${BASE}/ar/products/uniview-ipc3532lb-adzk-g`)
    await expect(page).toHaveTitle(/^كاميرا Uniview IPC3532LB-ADZK-G/)
    await expect(page.getByRole('img', { name: 'كاميرا مراقبة Uniview IPC3532LB-ADZK-G بدقة 2 ميجابكسل' }).first()).toBeVisible()
  })
})
