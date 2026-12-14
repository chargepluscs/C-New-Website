import { expect, type Page, test } from '@playwright/test'

import {
  deleteLeads,
  ensureContactFormBlock,
  leadsFor,
  setFormRecipients,
  useFreshIp,
  verifiedRecipient,
  waitFillTime,
} from '../helpers/forms'
import { codeIn, waitForMail } from '../helpers/mailpit'

/** §8.1 B + H: contact form → email code → lead (verified) → email to the contact recipient. */
const BASE = 'http://localhost:3000'
const RECIPIENT = 'contact-e2e@chargeplus.test'
const stamp = Date.now()
const visitors: string[] = []
let restore: Awaited<ReturnType<typeof setFormRecipients>>

const copy = {
  en: { email: 'Email', phone: 'Phone', governorate: 'Governorate / city', optional: 'optional', message: 'Message', send: 'Send message', code: 'Verification code', confirm: 'Confirm and send', thanks: "Thank you, we've got it" },
  ar: { email: 'البريد الإلكتروني', phone: 'رقم الهاتف', governorate: 'المحافظة / المدينة', optional: 'اختياري', message: 'الرسالة', send: 'إرسال الرسالة', code: 'رمز التحقق', confirm: 'تأكيد وإرسال', thanks: 'شكرًا لك، وصلتنا رسالتك' },
}

async function fillAndSend(page: Page, locale: 'en' | 'ar', email: string) {
  const t = copy[locale]
  await page.goto(`${BASE}/${locale}/contact`)
  const form = page.locator('form[data-form="contact"]')
  await expect(form).toBeVisible()
  await form.getByRole('textbox', { name: t.email, exact: true }).fill(email)
  await form.getByRole('textbox', { name: t.phone, exact: true }).fill('0100 123 4567')
  // Optional fields keep "(optional)" in their accessible name, so screen readers say it too.
  await form.getByRole('combobox', { name: `${t.governorate} (${t.optional})`, exact: true }).selectOption('giza')
  await form.getByRole('textbox', { name: t.message, exact: true }).fill(`e2e ${locale} message ${stamp}`)
  await waitFillTime(page)
  await form.getByRole('button', { name: t.send }).click()
  await expect(page.locator('[data-form-state="code"]')).toBeVisible()
  await expect(page.locator('[data-form-state="code"]')).toContainText(email)
}

test.describe.serial('Contact form', () => {
  test.beforeAll(async () => {
    await ensureContactFormBlock()
    const id = await verifiedRecipient(RECIPIENT)
    restore = await setFormRecipients({ contact: [id], contactAutoReply: true })
  })

  test.afterAll(async () => {
    await setFormRecipients(restore)
    await deleteLeads(visitors)
  })

  test('shows field errors in the browser before sending', async ({ page }) => {
    await page.goto(`${BASE}/en/contact`)
    const form = page.locator('form[data-form="contact"]')
    await form.getByRole('button', { name: 'Send message' }).click()
    await expect(form.getByText('Please fill this in.').first()).toBeVisible()
    await form.getByRole('textbox', { name: 'Phone', exact: true }).fill('123')
    await form.getByRole('textbox', { name: 'Email', exact: true }).fill('not-an-email')
    await form.getByRole('textbox', { name: 'Message', exact: true }).click()
    await expect(form.getByText('Please enter a valid email address.')).toBeVisible()
  })

  for (const locale of ['en', 'ar'] as const) {
    test(`${locale}: delivers the message after the email code`, async ({ page }) => {
      const t = copy[locale]
      const email = `visitor-${locale}-${stamp}@example.com`
      visitors.push(email)
      await useFreshIp(page)
      const after = new Date()
      await fillAndSend(page, locale, email)
      expect(await leadsFor(email)).toHaveLength(0) // nothing saved before the code

      const codeMail = await waitForMail(email, { after, subject: /code|رمز/ })
      if (locale === 'ar') expect(codeMail.Subject).toContain('رمز')
      let code = codeIn(codeMail)!
      // Arabic-Indic digits are accepted in the code box.
      if (locale === 'ar') code = code.replace(/\d/g, (d) => String.fromCharCode(0x0660 + Number(d)))
      await page.getByLabel(t.code).fill(code)
      await page.getByRole('button', { name: t.confirm }).click()
      await expect(page.locator('[data-form-state="done"]')).toContainText(t.thanks)

      const staff = await waitForMail(RECIPIENT, { after, subject: new RegExp(email.replace(/[.+]/g, '\\$&')) })
      expect(staff.Subject).toMatch(/^Contact form: Sales/)
      expect(staff.ReplyTo[0]?.Address).toBe(email)
      expect(staff.Text).toContain(`e2e ${locale} message ${stamp}`)
      expect(staff.Text).toContain('+201001234567')
      expect(staff.Text).toContain('Giza')

      const [lead] = await leadsFor(email)
      expect(lead).toMatchObject({
        source: 'contact',
        emailVerified: true,
        locale,
        topic: 'sales',
        governorate: 'giza',
        notification: { status: 'sent', sentTo: RECIPIENT },
      })

      // Auto-reply in the visitor's language.
      const reply = await waitForMail(email, { after, subject: locale === 'ar' ? /وصلتنا/ : /received/ })
      expect(reply.HTML).toContain(locale === 'ar' ? 'dir="rtl"' : 'dir="ltr"')
    })
  }

  test('a returning visitor with a confirmed email is not asked again', async ({ page }) => {
    const email = `visitor-en-${stamp}@example.com` // confirmed in the test above, other browser context
    await useFreshIp(page)
    // New context: no cookie yet, so a code is asked for.
    await fillAndSend(page, 'en', email)
    const code = codeIn(await waitForMail(email, { subject: /code/, after: new Date(Date.now() - 10_000) }))!
    await page.getByLabel('Verification code').fill(code)
    await page.getByRole('button', { name: 'Confirm and send' }).click()
    await expect(page.locator('[data-form-state="done"]')).toBeVisible()

    // Same browser again: straight to "thank you".
    await page.goto(`${BASE}/en/contact`)
    const form = page.locator('form[data-form="contact"]')
    await form.getByRole('textbox', { name: 'Email', exact: true }).fill(email)
    await form.getByRole('textbox', { name: 'Phone', exact: true }).fill('0100 123 4567')
    await form.getByRole('textbox', { name: 'Message', exact: true }).fill('second message')
    await waitFillTime(page)
    await form.getByRole('button', { name: 'Send message' }).click()
    await expect(page.locator('[data-form-state="done"]')).toBeVisible()
  })

  test('the contact page is Egypt only: one WhatsApp number, Egyptian phone hint', async ({ page }) => {
    for (const locale of ['en', 'ar'] as const) {
      await page.goto(`${BASE}/${locale}/contact`)
      await expect(page.locator('#contact-channels a[href*="wa.me"]')).toHaveCount(1)
      await expect(page.locator('main')).not.toContainText(/Riyadh|Dubai|Saudi|UAE|Gulf|الرياض|دبي|السعودية|الإمارات|الخليج/)
      await expect(page.locator('form[data-form="contact"]')).toContainText('+20')
    }
  })

  test('5 wrong codes cancel the submission', async ({ page }) => {
    const email = `visitor-wrong-${stamp}@example.com`
    visitors.push(email)
    await useFreshIp(page)
    const after = new Date()
    await fillAndSend(page, 'en', email)
    const code = codeIn(await waitForMail(email, { after }))!
    const wrong = code === '000000' ? '111111' : '000000'
    for (const left of [4, 3, 2, 1]) {
      await page.getByLabel('Verification code').fill(wrong)
      await page.getByRole('button', { name: 'Confirm and send' }).click()
      await expect(page.locator('[data-form-state="code"]').getByRole('alert')).toContainText(`Tries left: ${left}`)
    }
    await page.getByLabel('Verification code').fill(wrong)
    await page.getByRole('button', { name: 'Confirm and send' }).click()
    // Back to the form with an explanation; nothing was saved.
    await expect(page.locator('form[data-form="contact"]')).toBeVisible()
    await expect(page.locator('form[data-form="contact"]').getByRole('alert')).toContainText('Too many wrong codes')
    expect(await leadsFor(email)).toHaveLength(0)
  })

  test('the honeypot is invisible and filled-in submissions are dropped', async ({ page }) => {
    const email = `visitor-bot-${stamp}@example.com`
    await useFreshIp(page)
    await page.goto(`${BASE}/en/contact`)
    const form = page.locator('form[data-form="contact"]')
    await expect(form.locator('input[name="website"]')).not.toBeInViewport()
    await form.locator('input[name="website"]').fill('http://spam.example', { force: true })
    await form.getByRole('textbox', { name: 'Email', exact: true }).fill(email)
    await form.getByRole('textbox', { name: 'Phone', exact: true }).fill('0100 123 4567')
    await form.getByRole('textbox', { name: 'Message', exact: true }).fill('spam')
    await waitFillTime(page)
    await form.getByRole('button', { name: 'Send message' }).click()
    await expect(page.locator('[data-form-state="done"]')).toBeVisible()
    expect(await leadsFor(email)).toHaveLength(0)
  })
})
