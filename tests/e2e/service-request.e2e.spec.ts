import { expect, type Page, test } from '@playwright/test'

import {
  deleteLeads,
  leadsFor,
  setFormRecipients,
  setServiceRecipients,
  useFreshIp,
  verifiedRecipient,
  waitFillTime,
} from '../helpers/forms'
import { codeIn, waitForMail } from '../helpers/mailpit'

/** §8.1 C: "Request this service" on every service page, routed per service. */
const BASE = 'http://localhost:3000'
const OWN = 'helpdesk-requests-e2e@chargeplus.test' // help-desk's own request email
const DEFAULT = 'service-requests-e2e@chargeplus.test' // SiteSettings default
const stamp = Date.now()
const visitors: string[] = []
let restoreSettings: Awaited<ReturnType<typeof setFormRecipients>>
let restoreService: Awaited<ReturnType<typeof setServiceRecipients>>

const copy = {
  en: { button: 'Request this service', company: 'Company name', email: 'Work email', phone: 'Phone', send: 'Send request', code: 'Verification code', confirm: 'Confirm and send' },
  ar: { button: 'اطلب هذه الخدمة', company: 'اسم الشركة', email: 'البريد الإلكتروني للعمل', phone: 'رقم الهاتف', send: 'إرسال الطلب', code: 'رمز التحقق', confirm: 'تأكيد وإرسال' },
}

async function requestService(page: Page, locale: 'en' | 'ar', slug: string, company: string, email: string, which: 'hero' | 'band') {
  const t = copy[locale]
  await page.goto(`${BASE}/${locale}/services/${slug}`)
  const buttons = page.getByRole('button', { name: t.button })
  await expect(buttons).toHaveCount(2) // hero and lower down
  await buttons.nth(which === 'hero' ? 0 : 1).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const service = (await page.locator('h1').textContent())!.trim()
  await expect(dialog.locator('[data-service-request-service]')).toHaveText(service)

  await dialog.getByRole('textbox', { name: t.company, exact: true }).fill(company)
  await dialog.getByRole('textbox', { name: t.email, exact: true }).fill(email)
  // A client abroad: any number typed with its +code is accepted.
  await dialog.getByRole('textbox', { name: t.phone, exact: true }).fill('+966 50 123 4567')
  await waitFillTime(page)
  const after = new Date()
  await dialog.getByRole('button', { name: t.send }).click()
  const code = codeIn(await waitForMail(email, { after }))!
  await dialog.getByRole('textbox', { name: t.code }).fill(code)
  await dialog.getByRole('button', { name: t.confirm }).click()
  await expect(dialog.locator('[data-form-state="done"]')).toBeVisible()
  return { service, after }
}

test.describe.serial('Request this service', () => {
  test.beforeAll(async () => {
    const own = await verifiedRecipient(OWN)
    const def = await verifiedRecipient(DEFAULT)
    restoreSettings = await setFormRecipients({ serviceRequests: [def] })
    restoreService = await setServiceRecipients('help-desk', [own])
  })

  test.afterAll(async () => {
    await setFormRecipients(restoreSettings)
    await setServiceRecipients('help-desk', restoreService.previous)
    await deleteLeads(visitors)
  })

  test('required fields: company, email and phone', async ({ page }) => {
    await page.goto(`${BASE}/en/services/managed-it`)
    await page.getByRole('button', { name: 'Request this service' }).first().click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Send request' }).click()
    await expect(dialog.getByText('Please fill this in.')).toHaveCount(3)
    // Escape closes the panel.
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  test('en: help desk request goes to the service’s own email', async ({ page }) => {
    const email = `req-helpdesk-${stamp}@example.com`
    visitors.push(email)
    await useFreshIp(page)
    const company = `Nile Clinics ${stamp}`
    const { service, after } = await requestService(page, 'en', 'help-desk', company, email, 'hero')

    const mail = await waitForMail(OWN, { after, subject: new RegExp(`${company}$`) })
    expect(mail.Subject).toBe(`Service request: ${service} – ${company}`)
    expect(mail.ReplyTo[0]?.Address).toBe(email)
    expect(mail.Text).toContain('+966501234567')
    expect(mail.Text).toContain('/en/services/help-desk')
    expect((await (await fetch('http://127.0.0.1:8025/api/v1/search?query=' + encodeURIComponent(`to:"${DEFAULT}" subject:"${company}"`))).json()).messages_count).toBe(0)

    const [lead] = await leadsFor(email)
    expect(lead).toMatchObject({ source: 'service-request', company, emailVerified: true, locale: 'en' })
    expect(lead!.service).toBe(restoreService.id)
  })

  test('ar: managed IT request (no own email) goes to the default recipient', async ({ page }) => {
    const email = `req-managed-${stamp}@example.com`
    visitors.push(email)
    await useFreshIp(page)
    const company = `شركة النيل ${stamp}`
    const { after } = await requestService(page, 'ar', 'managed-it', company, email, 'band')

    const mail = await waitForMail(DEFAULT, { after, subject: new RegExp(`${stamp}$`) })
    // Staff emails name the service in English, whatever the visitor's language.
    expect(mail.Subject).toMatch(/^Service request: IT Outsourcing & Managed Services – /)
    expect(mail.Subject).toContain(company)
    const [lead] = await leadsFor(email)
    expect(lead).toMatchObject({ source: 'service-request', locale: 'ar', notification: { status: 'sent', sentTo: DEFAULT } })
  })

  test('mobile: the form opens as a full-height sheet', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto(`${BASE}/ar/services/managed-it`)
    await page.getByRole('button', { name: copy.ar.button }).first().click()
    const box = await page.getByRole('dialog').boundingBox()
    expect(box).toMatchObject({ x: 0, width: 375, height: 812 })
  })

  test('the public API does not expose requests through the service', async ({ request }) => {
    const res = await request.get(`${BASE}/api/services?where[slug][equals]=help-desk&depth=0`)
    const doc = (await res.json()).docs[0]
    expect(doc.requests?.docs ?? []).toHaveLength(0)
    expect(doc.requestRecipients ?? []).not.toContainEqual(expect.objectContaining({ email: expect.anything() }))
  })
})
