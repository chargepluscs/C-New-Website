import { expect, test } from '@playwright/test'

/**
 * Phase 2 content pages, fed from Payload. Needs the local placeholder seed
 * (`npm run seed`) so the slugs below exist.
 */
const BASE = 'http://localhost:3000'
const WHATSAPP = /^https:\/\/wa\.me\/201080855155/

const routes = [
  '/services',
  '/services/managed-it',
  '/case-studies',
  '/case-studies/euronox',
  '/plans',
  '/products',
  '/products/dell-latitude-5530',
  '/products/category/laptops-pcs',
  '/products/category/laptops',
  '/insights',
  '/insights/managed-vs-in-house',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
]

test.describe('Content pages', () => {
  for (const locale of ['en', 'ar'] as const) {
    for (const route of routes) {
      test(`${locale}${route} renders`, async ({ page }) => {
        const res = await page.goto(`${BASE}/${locale}${route}`)
        expect(res?.status()).toBe(200)
        await expect(page.locator('html')).toHaveAttribute('lang', locale)
        await expect(page.locator('h1')).toHaveCount(1)
        await expect(page.locator('h1')).toBeVisible()
        await expect(page).toHaveTitle(/Charge\+/)
        // Canonical + both language alternates.
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
          'href',
          new RegExp(`/${locale}${route}$`),
        )
        await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveCount(1)
      })
    }
  }

  test('unknown pages return 404 in both locales', async ({ page }) => {
    for (const path of ['/en/nope', '/ar/nope', '/en/services/nope', '/ar/products/nope']) {
      const res = await page.goto(`${BASE}${path}`)
      expect(res?.status(), path).toBe(404)
    }
  })

  test('CMS redirect sends /en/home to /en', async ({ page }) => {
    await page.goto(`${BASE}/en/home`)
    await expect(page).toHaveURL(/\/en$/)
  })

  test('services list links to every service', async ({ page }) => {
    await page.goto(`${BASE}/en/services`)
    await expect(page.locator('main a[href^="/en/services/"]')).toHaveCount(8)
  })

  test('case studies filter by industry and sync the URL', async ({ page }) => {
    await page.goto(`${BASE}/en/case-studies`)
    const cards = page.locator('main article:visible')
    await expect(cards).toHaveCount(5)
    await page.getByLabel('Industry').selectOption('medical')
    await expect(page).toHaveURL(/industry=medical/)
    await expect(cards).toHaveCount(1)
    await expect(page.getByRole('status')).toContainText('1')
    // The filter survives a reload.
    await page.reload()
    await expect(cards).toHaveCount(1)
  })

  test('removed industry pages redirect to the case studies', async ({ page }) => {
    await page.goto(`${BASE}/en/industries/medical`)
    await expect(page).toHaveURL(/\/en\/case-studies\?industry=medical$/)
    await page.goto(`${BASE}/ar/industries`)
    await expect(page).toHaveURL(/\/ar\/case-studies$/)
  })

  for (const locale of ['en', 'ar'] as const) {
    const L = {
      en: { cpu: 'CPU', brand: 'Brand', sort: 'Sort by', search: 'Search' },
      ar: { cpu: 'المعالج', brand: 'العلامة التجارية', sort: 'ترتيب حسب', search: 'بحث' },
    }[locale]
    // Counts are relative, so these hold for the seed alone and after the old-site import.
    test(`${locale} products: search, tick-box filters, sorting and shared links`, async ({ page }) => {
      await page.goto(`${BASE}/${locale}/products`)
      const cards = page.locator('main article:visible')
      // Only the first page of matches is rendered as cards, so count matches from the status line.
      const shown = async () => Number((await page.getByRole('status').filter({ hasText: /\d+/ }).first().textContent())?.match(/\d+/)?.[0])
      const group = (label: string) => page.getByRole('group', { name: label, exact: true })
      const tick = (label: string, option: RegExp) => group(label).getByRole('checkbox', { name: option })
      await expect(cards.first()).toBeVisible()
      const all = await shown()
      expect(all).toBeGreaterThanOrEqual(9)
      // Long lists render 24 cards at a time.
      if (all > 24) {
        await expect(cards).toHaveCount(24)
        await page.getByRole('button', { name: /\(?\d+\)?/ }).filter({ hasText: locale === 'en' ? 'Show' : 'عرض' }).click()
        await expect(cards).toHaveCount(Math.min(48, all))
      }
      // Search: name, brand or model; Arabic-Indic digits work too.
      const box = page.getByRole('searchbox', { name: L.search })
      await box.fill('elitebook 850 g8')
      await expect.poll(shown).toBe(1)
      await box.fill('')
      await expect.poll(shown).toBe(all)
      // Ticks in one filter widen the list; filters together narrow it.
      await tick(L.cpu, /^Core i7\b/).check()
      await expect(page).toHaveURL(/spec-cpu-family=core-i7/)
      await expect.poll(shown).toBeLessThan(all)
      const i7 = await shown()
      expect(i7).toBeGreaterThan(0)
      await tick(L.cpu, /^Core i5\b/).check()
      await expect.poll(shown).toBeGreaterThan(i7)
      await tick(L.cpu, /^Core i5\b/).uncheck()
      await expect.poll(shown).toBe(i7)
      await tick(L.brand, /^HP\b/).check()
      await expect.poll(shown).toBeLessThan(i7)
      await expect(cards.first()).toContainText('HP')
      await tick(L.brand, /^HP\b/).uncheck()
      await tick(L.cpu, /^Core i7\b/).uncheck()
      await expect.poll(shown).toBe(all)
      // Cheapest first by default (the entry-level Latitude 3500); dearest first on request.
      // Products with "Ask for price" come after the priced ones either way.
      await expect(cards.first()).toContainText('Latitude 3500')
      await page.getByLabel(L.sort, { exact: true }).selectOption('price-desc')
      await expect(page).toHaveURL(/sort=price-desc/)
      await expect(cards.first()).toContainText('EliteBook 850 G8')
      // A shared link restores the filters.
      await page.goto(`${BASE}/${locale}/products?spec-cpu-family=core-i7`)
      await expect.poll(shown).toBe(i7)
      await expect(tick(L.cpu, /^Core i7\b/)).toBeChecked()
    })
  }

  test('ar products search is Arabic-aware', async ({ page }) => {
    await page.goto(`${BASE}/ar/products`)
    const cards = page.locator('main article:visible')
    const box = page.getByRole('searchbox')
    await expect(cards.first()).toBeVisible()
    // Arabic-Indic digits find "3500"; alef with hamza typed without it: "اعمال" finds "أعمال".
    await box.fill('latitude ٣٥٠٠')
    await expect(cards).toHaveCount(1)
    await expect(cards.first()).toContainText('3500')
    await box.fill('لابتوب اعمال اقتصادي')
    await expect(cards).toHaveCount(1)
  })

  for (const locale of ['en', 'ar'] as const) {
    test(`${locale} category pages: subcategories, products, breadcrumbs, template specs`, async ({ page }) => {
      await page.goto(`${BASE}/${locale}/products/category/laptops-pcs`)
      const subs = page.locator('main nav ul a')
      const cards = page.locator('main article')
      await expect(subs).toHaveCount(2)
      // A main category lists its subcategories' products.
      await expect(cards.first()).toBeVisible()
      const inMain = await cards.count()
      expect(inMain).toBeGreaterThanOrEqual(9)
      await page.locator(`main nav ul a[href$="/${locale}/products/category/laptops"]`).click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/products/category/laptops$`))
      await expect.poll(() => cards.count()).toBeGreaterThanOrEqual(9)
      expect(await cards.count()).toBeLessThanOrEqual(inMain)
      await page.locator(`main article a[href$="/${locale}/products/dell-latitude-5530"]`).first().click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/products/dell-latitude-5530$`))
      // Breadcrumb links back to the subcategory; specs use the template's labels and choices.
      await expect(page.locator(`main nav a[href$="/${locale}/products/category/laptops"]`)).toBeVisible()
      const specs = page.locator('main dl')
      await expect(specs).toContainText('Core i5')
      await expect(specs).toContainText(locale === 'en' ? 'Screen size' : 'حجم الشاشة')
    })
  }

  for (const locale of ['en', 'ar'] as const) {
    test(`${locale} product page has a Buy on WhatsApp link with the product`, async ({ page }) => {
      await page.goto(`${BASE}/${locale}/products/dell-latitude-5530`)
      const buy = page.locator('main a[href*="wa.me"]').first()
      await expect(buy).toBeVisible()
      const href = (await buy.getAttribute('href')) ?? ''
      expect(href).toMatch(WHATSAPP)
      expect(decodeURIComponent(href)).toContain(`/${locale}/products/dell-latitude-5530`)
      // Product JSON-LD is present.
      const ld = await page.locator('script[type="application/ld+json"]').allTextContents()
      expect(ld.some((s) => s.includes('"@type":"Product"'))).toBe(true)
    })
  }

  test('plans page has a comparison table and FAQ', async ({ page }) => {
    await page.goto(`${BASE}/en/plans`)
    await expect(page.locator('table')).toBeVisible()
    await expect(page.locator('table thead th')).toHaveCount(4)
    const faq = page.locator('details').first()
    await faq.locator('summary').focus()
    await page.keyboard.press('Enter')
    await expect(faq).toHaveAttribute('open', '')
  })

  test('content pages have no horizontal overflow on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    for (const locale of ['en', 'ar']) {
      for (const route of [
        '/plans',
        '/products',
        '/case-studies',
        '/services/managed-it',
        '/contact',
      ]) {
        await page.goto(`${BASE}/${locale}${route}`)
        const [scrollWidth, innerWidth] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          window.innerWidth,
        ])
        expect(scrollWidth, `${locale}${route}`).toBeLessThanOrEqual(innerWidth)
      }
    }
  })
})
