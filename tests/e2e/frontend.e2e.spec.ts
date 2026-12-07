import { expect, test } from '@playwright/test'

test.describe('Frontend', () => {
  test('root redirects to English home', async ({ page }) => {
    await page.goto('http://localhost:3000')
    await expect(page).toHaveURL(/\/en$/)
    await expect(page).toHaveTitle(/Charge\+/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  })

  test('Arabic home is right-to-left', async ({ page }) => {
    await page.goto('http://localhost:3000/ar')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.locator('h1').first()).toBeVisible()
  })
})
