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
  '/industries',
  '/industries/medical',
  '/case-studies',
  '/case-studies/euronox',
  '/plans',
  '/products',
  '/products/compact-desktop',
  '/products/category/networking',
  '/products/category/switches',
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

  test('products search and category filter', async ({ page }) => {
    await page.goto(`${BASE}/en/products`)
    const cards = page.locator('main article:visible')
    await expect(cards).toHaveCount(8)
    await page.getByRole('searchbox').fill('desktop')
    await expect(cards).toHaveCount(1)
    await page.getByRole('searchbox').fill('')
    // Main category: its subcategories' products match (switch + access point).
    await page.getByLabel('Category', { exact: true }).selectOption('networking')
    await expect(cards).toHaveCount(2)
  })

  for (const locale of ['en', 'ar'] as const) {
    const L = {
      en: { category: 'Category', sub: 'Subcategory', ports: 'Ports', brand: 'Brand', stock: 'Availability', sort: 'Sort by' },
      ar: { category: 'الفئة', sub: 'الفئة الفرعية', ports: 'المنافذ', brand: 'العلامة التجارية', stock: 'التوفر', sort: 'ترتيب حسب' },
    }[locale]
    test(`${locale} products: subcategory, spec, brand, stock filters and sorting`, async ({ page }) => {
      await page.goto(`${BASE}/${locale}/products`)
      const cards = page.locator('main article:visible')
      const pick = (label: string) => page.getByLabel(label, { exact: true })
      await expect(cards).toHaveCount(8)
      // Spec and subcategory filters only appear once a category is chosen.
      await expect(pick(L.ports)).toHaveCount(0)
      await pick(L.category).selectOption('networking')
      await expect(cards).toHaveCount(2)
      await pick(L.sub).selectOption('switches')
      await expect(cards).toHaveCount(1)
      await pick(L.sub).selectOption('')
      await pick(L.ports).selectOption('24')
      await expect(cards).toHaveCount(1)
      await expect(page).toHaveURL(/category=networking&spec-ports=24/)
      // Changing the category clears filters that no longer apply.
      await pick(L.category).selectOption('surveillance')
      await expect(pick(L.ports)).toHaveCount(0)
      await expect(cards).toHaveCount(2)
      await pick(L.category).selectOption('')
      await pick(L.brand).selectOption('uniview')
      await expect(cards).toHaveCount(2)
      await pick(L.brand).selectOption('')
      await pick(L.stock).selectOption('in-stock')
      await expect(cards).toHaveCount(8)
      // Sorting by name (numbers in natural order).
      await pick(L.sort).selectOption('name')
      await expect(page).toHaveURL(/sort=name/)
      await expect(cards.first()).toContainText(locale === 'en' ? '4 MP IP dome camera' : 'Microsoft 365')
      // A shared link restores the filters.
      await page.goto(`${BASE}/${locale}/products?category=networking&sub=wireless`)
      await expect(cards).toHaveCount(1)
      await expect(pick(L.sub)).toHaveValue('wireless')
    })
  }

  test('ar products search is Arabic-aware', async ({ page }) => {
    await page.goto(`${BASE}/ar/products`)
    const cards = page.locator('main article:visible')
    const box = page.getByRole('searchbox')
    await expect(cards).toHaveCount(8)
    // "شبكه" (ه, not ة) finds "محوّل شبكة"; Arabic-Indic digits find "24".
    await box.fill('شبكه مدار')
    await expect(cards).toHaveCount(1)
    await box.fill('٢٤')
    await expect(cards).toHaveCount(1)
    await expect(cards.first()).toContainText('24')
    // Alef with hamza typed without it: "اعمال" finds "لابتوب أعمال".
    await box.fill('لابتوب اعمال')
    await expect(cards).toHaveCount(1)
  })

  for (const locale of ['en', 'ar'] as const) {
    test(`${locale} category pages: subcategories, products, breadcrumbs, template specs`, async ({ page }) => {
      await page.goto(`${BASE}/${locale}/products/category/networking`)
      const subs = page.locator('main nav ul a')
      await expect(subs).toHaveCount(2)
      await expect(page.locator('main article')).toHaveCount(2)
      await subs.first().click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/products/category/switches$`))
      await expect(page.locator('main article')).toHaveCount(1)
      await page.locator('main article a').first().click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/products/managed-switch-24$`))
      // Breadcrumb links back to the subcategory; specs use the template's labels and names.
      await expect(page.locator(`main nav a[href$="/${locale}/products/category/switches"]`)).toBeVisible()
      const specs = page.locator('main dl')
      await expect(specs).toContainText(locale === 'en' ? 'Web & cloud' : 'ويب وسحابة')
      await expect(specs).toContainText(locale === 'en' ? 'Yes' : 'نعم')
    })
  }

  for (const locale of ['en', 'ar'] as const) {
    test(`${locale} product page has a Buy on WhatsApp link with the product`, async ({ page }) => {
      await page.goto(`${BASE}/${locale}/products/compact-desktop`)
      const buy = page.locator('main a[href*="wa.me"]').first()
      await expect(buy).toBeVisible()
      const href = (await buy.getAttribute('href')) ?? ''
      expect(href).toMatch(WHATSAPP)
      expect(decodeURIComponent(href)).toContain(`/${locale}/products/compact-desktop`)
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
