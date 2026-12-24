import { expect, type Page, test } from '@playwright/test'

import { BASE } from '../helpers/admin-api'

// First-time visitors: no answer saved yet.
test.use({ storageState: { cookies: [], origins: [] } })

const banner = (page: Page) => page.locator('[data-cookie-banner]')
const saved = async (page: Page) =>
  (await page.context().cookies()).find((c) => c.name === 'cp_consent')?.value

for (const [locale, l] of [
  ['en', { reject: 'Reject all', accept: 'Accept all', choose: 'Let me choose', save: 'Save my choices', analytics: 'Analytics', settings: 'Cookie settings' }],
  ['ar', { reject: 'رفض الكل', accept: 'قبول الكل', choose: 'دعني أختار', save: 'حفظ اختياراتي', analytics: 'التحليلات', settings: 'إعدادات الكوكيز' }],
] as const) {
  test.describe(`Cookie banner (${locale})`, () => {
    test('rejecting is remembered', async ({ page }) => {
      await page.goto(`${BASE}/${locale}/plans`)
      await expect(banner(page)).toBeVisible()
      expect(await saved(page)).toBeUndefined()
      await banner(page).getByRole('button', { name: l.reject }).click()
      await expect(banner(page)).toBeHidden()
      expect(await saved(page)).toBe('1.a0.m0')
      await page.reload()
      await expect(page.getByRole('button', { name: l.settings })).toBeVisible()
      await expect(banner(page)).toBeHidden()
    })

    test('one purpose can be allowed, then changed from the footer', async ({ page }) => {
      await page.goto(`${BASE}/${locale}/plans`)
      await banner(page).getByRole('button', { name: l.choose }).click()
      const analytics = banner(page).getByRole('checkbox', { name: l.analytics })
      await expect(analytics).not.toBeChecked()
      await analytics.check()
      await banner(page).getByRole('button', { name: l.save }).click()
      await expect(banner(page)).toBeHidden()
      expect(await saved(page)).toBe('1.a1.m0')

      const settings = page.getByRole('button', { name: l.settings })
      await settings.click()
      await expect(analytics).toBeChecked()
      await page.keyboard.press('Escape')
      await expect(banner(page)).toBeHidden()
      await expect(settings).toBeFocused()

      await settings.click()
      await banner(page).getByRole('button', { name: l.accept }).click()
      expect(await saved(page)).toBe('1.a1.m1')
    })
  })
}
