import { expect, test } from '@playwright/test'

const BASE = 'http://localhost:3000'
const WHATSAPP = /^https:\/\/wa\.me\/201080855155/

test.describe('Frontend', () => {
  test('root redirects to English home', async ({ page }) => {
    await page.goto(BASE)
    await expect(page).toHaveURL(/\/en$/)
    await expect(page).toHaveTitle(/Charge\+/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  })

  test('Arabic home is right-to-left', async ({ page }) => {
    await page.goto(`${BASE}/ar`)
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.locator('h1').first()).toBeVisible()
  })

  for (const locale of ['en', 'ar'] as const) {
    test(`${locale} homepage renders every section`, async ({ page }) => {
      const res = await page.goto(`${BASE}/${locale}`)
      expect(res?.status()).toBe(200)

      await expect(page.locator('h1')).toHaveCount(1)
      for (const id of [
        'clients',
        'intents',
        'services',
        'results',
        'case-studies',
        'industries',
        'plans',
        'health-check',
        'testimonials',
        'partners',
        'coverage',
        'insights',
        'get-started',
      ]) {
        await expect(page.locator(`section#${id}`), `section #${id}`).toHaveCount(1)
      }
      await expect(page.locator('header')).toBeVisible()
      await expect(page.locator('footer')).toBeVisible()
      // 8 services in the bento, 5 case studies, 3 plans.
      await expect(page.locator('#services article')).toHaveCount(8)
      await expect(page.locator('#case-studies article')).toHaveCount(5)
      await expect(page.locator('#plans article')).toHaveCount(3)
    })

    test(`${locale} WhatsApp links point to the Charge+ number`, async ({ page }) => {
      await page.goto(`${BASE}/${locale}`)
      const hrefs = await page
        .locator('a[href*="wa.me"]')
        .evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''))
      expect(hrefs.length).toBeGreaterThan(3)
      for (const href of hrefs) expect(href).toMatch(WHATSAPP)
      // Floating button is present and opens in a new tab.
      const fab = page.locator('a.fixed[href*="wa.me"]')
      await expect(fab).toBeVisible()
      await expect(fab).toHaveAttribute('target', '_blank')
    })
  }

  test('language switcher goes to the other locale', async ({ page }) => {
    await page.goto(`${BASE}/en`)
    await page.locator('header a[hreflang="ar"]').first().click()
    await expect(page).toHaveURL(/\/ar$/, { timeout: 15_000 })
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  })

  test('mobile menu opens and closes', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto(`${BASE}/en`)
    const toggle = page.getByRole('button', { name: 'Open menu' })
    await toggle.click()
    await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    await expect(
      page.locator('header nav').last().getByRole('link', { name: 'Plans' }),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Open menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  test('menu panel shows headings only; a tap opens the submenu; Contact us is listed', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    for (const locale of ['en', 'ar'] as const) {
      const L = {
        en: { open: 'Open menu', services: 'Services', all: 'All services', contact: 'Contact us', industries: 'Industries' },
        ar: { open: 'فتح القائمة', services: 'الخدمات', all: 'كل الخدمات', contact: 'اتصل بنا', industries: 'القطاعات' },
      }[locale]
      await page.goto(`${BASE}/${locale}`)
      await page.getByRole('button', { name: L.open }).click()
      const panel = page.locator('header nav').last()
      await expect(panel.getByRole('link', { name: L.contact })).toHaveAttribute('href', `/${locale}/contact`)
      const services = panel.getByRole('button', { name: L.services })
      await expect(services).toHaveAttribute('aria-expanded', 'false')
      await expect(panel.getByRole('link', { name: L.all })).toBeHidden()
      await services.click()
      await expect(services).toHaveAttribute('aria-expanded', 'true')
      await expect(panel.getByRole('link', { name: L.all })).toBeVisible()
      // One submenu at a time.
      await panel.getByRole('button', { name: L.industries }).click()
      await expect(services).toHaveAttribute('aria-expanded', 'false')
      await panel.getByRole('link', { name: L.all }).waitFor({ state: 'hidden' })
    }
  })

  test('menu panel opens a submenu on hover (mouse)', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 900 })
    await page.goto(`${BASE}/en`)
    await page.getByRole('button', { name: 'Open menu' }).click()
    const panel = page.locator('header nav').last()
    await panel.getByRole('button', { name: 'Services' }).hover()
    await expect(panel.getByRole('link', { name: 'All services' })).toBeVisible()
  })

  test('page has no horizontal overflow on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    for (const locale of ['en', 'ar']) {
      await page.goto(`${BASE}/${locale}`)
      const [scrollWidth, innerWidth] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        window.innerWidth,
      ])
      expect(scrollWidth, locale).toBeLessThanOrEqual(innerWidth)
    }
  })
})
