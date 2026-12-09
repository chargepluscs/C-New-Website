import { test, expect, Page } from '@playwright/test'
import { login } from '../helpers/login'
import { seedTestUser, cleanupTestUser, testUser } from '../helpers/seedUser'

test.describe('Admin Panel', () => {
  let page: Page

  test.beforeAll(async ({ browser }) => {
    await seedTestUser()

    const context = await browser.newContext()
    page = await context.newPage()

    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await cleanupTestUser()
  })

  test('can navigate to dashboard', async () => {
    await page.goto('http://localhost:3000/admin')
    await expect(page).toHaveURL('http://localhost:3000/admin')
    const dashboardArtifact = page.locator('span[title="Dashboard"]').first()
    await expect(dashboardArtifact).toBeVisible()
  })

  test('can navigate to list view', async () => {
    await page.goto('http://localhost:3000/admin/collections/users')
    await expect(page).toHaveURL(/\/admin\/collections\/users(\?|$)/)
    const listViewArtifact = page.locator('h1', { hasText: 'Users' }).first()
    await expect(listViewArtifact).toBeVisible()
  })

  test('can navigate to edit view', async () => {
    await page.goto('http://localhost:3000/admin/collections/users/create')
    await expect(page).toHaveURL(/\/admin\/collections\/users\/[a-zA-Z0-9-_]+/)
    const editViewArtifact = page.locator('input[name="email"]')
    await expect(editViewArtifact).toBeVisible()
  })

  test('can edit a service and see it on the site', async () => {
    await page.goto('http://localhost:3000/admin/collections/services')
    await page.getByRole('link', { name: 'Technical Support & Help Desk' }).first().click()
    await expect(page).toHaveURL(/\/admin\/collections\/services\/\d+/)

    const title = page.locator('#field-title')
    // The edit view can take a while on a cold `next dev` compile.
    await expect(title).toHaveValue('Technical Support & Help Desk', { timeout: 30_000 })
    const edited = 'Technical Support & Help Desk (e2e edit)'
    await title.fill(edited)
    await page.locator('#action-save').click()
    // Saving can be slow while the dev server compiles for parallel specs.
    await expect(page.getByText(/updated successfully/i).first()).toBeVisible({ timeout: 20_000 })

    try {
      const site = await page.context().newPage()
      await site.goto('http://localhost:3000/en/services/help-desk')
      await expect(site.locator('h1')).toHaveText(edited)
      // The Arabic version is a separate locale and is untouched.
      await site.goto('http://localhost:3000/ar/services/help-desk')
      await expect(site.locator('h1')).not.toHaveText(edited)
      await site.close()
    } finally {
      // Put the seed title back.
      await title.fill('Technical Support & Help Desk')
      await page.locator('#action-save').click()
      // Saving can be slow while the dev server compiles for parallel specs.
      await expect(page.getByText(/updated successfully/i).first()).toBeVisible({ timeout: 20_000 })
    }
  })
})
