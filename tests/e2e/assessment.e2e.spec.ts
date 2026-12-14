import { expect, type Page, test } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'
import { deleteLeads, leadsFor, useFreshIp, verifiedRecipient, waitFillTime } from '../helpers/forms'
import { codeIn, waitForMail } from '../helpers/mailpit'

/** §12.2 Stage 10: /free-it-assessment, three steps → email code → lead → email to staff. */
const BASE = 'http://localhost:3000'
const RECIPIENT = 'assessment-e2e@chargeplus.test'
const stamp = Date.now()
const visitors: string[] = []
let restore: number[] = []

const copy = {
  en: {
    company: 'Company name',
    size: '26-50',
    painBackups: 'Backups',
    name: 'Full name',
    email: 'Work email',
    phone: 'Mobile',
    next: 'Next',
    back: 'Back',
    send: 'Book my free assessment',
    code: 'Verification code',
    confirm: 'Confirm and send',
    thanks: 'your assessment is booked',
    step: (n: number) => `Step ${n} of 3`,
    required: 'Please fill this in.',
  },
  ar: {
    company: 'اسم الشركة',
    size: '26-50',
    painBackups: 'النسخ الاحتياطي',
    name: 'الاسم بالكامل',
    email: 'بريد العمل',
    phone: 'رقم الموبايل',
    next: 'التالي',
    back: 'رجوع',
    send: 'احجز تقييمي المجاني',
    code: 'رمز التحقق',
    confirm: 'تأكيد وإرسال',
    thanks: 'تم حجز تقييمك',
    step: (n: number) => `الخطوة ${n} من 3`,
    required: 'يرجى ملء هذا الحقل.',
  },
}

async function setAssessmentRecipients(ids: number[]): Promise<number[]> {
  const payload = await getPayload({ config })
  const s = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  const before = (s.formRecipients?.assessment ?? []).map((r) => (typeof r === 'object' ? r.id : r))
  await payload.updateGlobal({
    slug: 'site-settings',
    data: { formRecipients: { assessment: ids } },
    context: { disableRevalidate: true },
  })
  return before
}

const form = (page: Page) => page.locator('form[data-form="assessment"]')
/**
 * The form saves its progress in this tab from its first effect, so once that is there React has
 * hydrated. A click before then is a plain GET submit that reloads the page (slow dev server, busy suite).
 */
const hydrated = (page: Page) =>
  expect.poll(() => page.evaluate(() => sessionStorage.getItem('cp:assessment-progress'))).not.toBeNull()

test.describe.serial('Free IT assessment', () => {
  test.beforeAll(async () => {
    restore = await setAssessmentRecipients([await verifiedRecipient(RECIPIENT)])
  })
  test.afterAll(async () => {
    await setAssessmentRecipients(restore)
    await deleteLeads(visitors)
  })

  for (const locale of ['en', 'ar'] as const) {
    test(`${locale}: three steps, a refresh keeps the answers, the code completes it`, async ({ page }) => {
      const t = copy[locale]
      const email = `assessment-${locale}-${stamp}@example.com`
      visitors.push(email)
      await useFreshIp(page)
      await page.goto(`${BASE}/${locale}/free-it-assessment`)
      await expect(page.locator('h1')).toBeVisible()
      const f = form(page)

      // Step 1: Next checks this step only.
      await expect(f.locator('[data-form-step="1"]')).toContainText(t.step(1))
      await hydrated(page)
      await f.getByRole('button', { name: t.next }).click()
      await expect(f.getByText(t.required).first()).toBeVisible()
      await f.getByRole('textbox', { name: t.company }).fill(`E2E Co ${locale}`)
      await f.getByRole('radio', { name: t.size, exact: true }).check()
      await f.getByRole('button', { name: t.next }).click()

      // Step 2, then a refresh: still on step 2 with the answers kept.
      await expect(f.locator('[data-form-step="2"]')).toBeVisible()
      await f.getByRole('checkbox', { name: t.painBackups }).check()
      await page.reload()
      await expect(form(page).locator('[data-form-step="2"]')).toBeVisible()
      await expect(form(page).getByRole('checkbox', { name: t.painBackups })).toBeChecked()
      await form(page).getByRole('button', { name: t.back }).click()
      await expect(form(page).getByRole('textbox', { name: t.company })).toHaveValue(`E2E Co ${locale}`)
      await form(page).getByRole('button', { name: t.next }).click()
      await form(page).getByRole('button', { name: t.next }).click()

      // Step 3.
      await expect(form(page).locator('[data-form-step="3"]')).toBeVisible()
      await form(page).getByRole('textbox', { name: t.name }).fill('Mona Adel')
      await form(page).getByRole('textbox', { name: t.email }).fill(email)
      await form(page).getByRole('textbox', { name: t.phone }).fill('0100 123 4567')
      await waitFillTime(page)
      const after = new Date()
      await form(page).getByRole('button', { name: t.send }).click()
      await expect(page.locator('[data-form-state="code"]')).toContainText(email)
      expect(await leadsFor(email)).toHaveLength(0)

      const code = codeIn(await waitForMail(email, { after, subject: /code|رمز/ }))!
      await page.getByLabel(t.code).fill(code)
      await page.getByRole('button', { name: t.confirm }).click()
      const done = page.locator('[data-form-state="done"]')
      await expect(done).toContainText(t.thanks)

      const [lead] = await leadsFor(email)
      expect(lead).toMatchObject({
        source: 'assessment',
        company: `E2E Co ${locale}`,
        companySize: '26-50',
        painPoints: ['backups'],
        emailVerified: true,
        locale,
        preferredContact: 'whatsapp',
        visitType: 'either',
        notification: { status: 'sent', sentTo: RECIPIENT },
      })
      // The thank-you WhatsApp button carries the company and the request number.
      const wa = decodeURIComponent((await done.locator('a[href*="wa.me"]').getAttribute('href')) ?? '')
      expect(wa).toContain(`E2E Co ${locale}`)
      expect(wa).toContain(String(lead!.id))
      await waitForMail(RECIPIENT, { after, subject: new RegExp(`E2E Co ${locale}`) })

      // Sent: a fresh visit starts empty again.
      await page.reload()
      await expect(form(page).locator('[data-form-step="1"]')).toBeVisible()
      await expect(form(page).getByRole('textbox', { name: t.company })).toHaveValue('')
    })
  }

  test('a quiz result prefills the form', async ({ page }) => {
    // Like the quiz: leave the answers in this tab, then open the form. Set them on a page without
    // the form, or a form still hydrating there would take them first and keep them as its progress.
    await page.goto(`${BASE}/robots.txt`)
    await page.evaluate(() =>
      sessionStorage.setItem(
        'cp:assessment-prefill',
        JSON.stringify({ company: 'Quiz Co', companySize: '11-25', name: 'Omar', email: 'omar@example.com' }),
      ),
    )
    await page.goto(`${BASE}/en/free-it-assessment`)
    const f = form(page)
    await expect(f).toContainText("We've filled in what you told us in the health check.")
    await expect(f.getByRole('textbox', { name: 'Company name' })).toHaveValue('Quiz Co')
    await expect(f.getByRole('radio', { name: '11-25', exact: true })).toBeChecked()
  })

  test('works on a phone without sideways scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    for (const locale of ['en', 'ar']) {
      await page.goto(`${BASE}/${locale}/free-it-assessment`)
      const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
      expect(sw, locale).toBeLessThanOrEqual(iw)
    }
  })
})
