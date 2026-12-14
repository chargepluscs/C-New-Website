import { expect, test } from '@playwright/test'

import { deleteLeads, leadsFor, useFreshIp, waitFillTime } from '../helpers/forms'
import { codeIn, waitForMail } from '../helpers/mailpit'

/** §12.2 Stage 11: /it-health-check — 12 questions, score at once, report unlocked by email code. */
const BASE = 'http://localhost:3000'
const stamp = Date.now()
const visitors: string[] = []

const copy = {
  en: {
    start: 'Start the check',
    back: 'Back',
    name: 'Your name',
    email: 'Work email',
    company: 'Company',
    send: 'Show my full report',
    code: 'Verification code',
    confirm: 'Confirm and send',
    areas: 'Your score by area',
    book: 'Book a free assessment',
    progress: 'Question 4 of 12',
  },
  ar: {
    start: 'ابدأ الفحص',
    back: 'رجوع',
    name: 'اسمك',
    email: 'بريد العمل',
    company: 'الشركة',
    send: 'اعرض تقريري الكامل',
    code: 'رمز التحقق',
    confirm: 'تأكيد وإرسال',
    areas: 'نتيجتك حسب الجانب',
    book: 'احجز تقييمًا مجانيًا',
    progress: 'السؤال 4 من 12',
  },
}

test.describe.serial('IT health check', () => {
  test.afterAll(async () => {
    await deleteLeads(visitors)
  })

  for (const locale of ['en', 'ar'] as const) {
    test(`${locale}: answer 12 questions, see the score, unlock the report with a code`, async ({ page }) => {
      const t = copy[locale]
      const email = `quiz-${locale}-${stamp}@example.com`
      visitors.push(email)
      await useFreshIp(page)
      await page.goto(`${BASE}/${locale}/it-health-check`)
      await page.getByRole('button', { name: t.start }).click()

      const quiz = page.locator('[data-quiz-state="question"]')
      // The worst answer to the two backup questions, the best everywhere else.
      for (let n = 1; n <= 12; n++) {
        await expect(quiz).toHaveAttribute('data-question', String(n))
        if (n === 4) await expect(quiz).toContainText(t.progress)
        const options = quiz.locator('ul button')
        await (n <= 2 ? options.first() : options.last()).click()
        if (n === 3) {
          // Back keeps the earlier answer.
          await expect(quiz).toHaveAttribute('data-question', '4')
          await page.getByRole('button', { name: t.back }).click()
          await expect(quiz).toHaveAttribute('data-question', '3')
          await expect(options.last()).toHaveAttribute('aria-pressed', 'true')
          await options.last().click()
        }
      }

      // Score at once: backup 0, the rest 100 → 83, Strong.
      const result = page.locator('[data-quiz-state="result"]')
      await expect(result.locator('[data-quiz-score]')).toHaveText('83')
      await expect(result.locator('[data-quiz-band="strong"]')).toBeVisible()

      const form = page.locator('form[data-form="quiz"]')
      await form.getByRole('textbox', { name: t.name }).fill('Mona Adel')
      await form.getByRole('textbox', { name: t.email }).fill(email)
      await form.getByRole('textbox', { name: t.company }).fill(`Quiz Co ${locale}`)
      await waitFillTime(page)
      const after = new Date()
      await form.getByRole('button', { name: t.send }).click()
      const code = codeIn(await waitForMail(email, { after, subject: /code|رمز/ }))!
      await page.getByLabel(t.code).fill(code)
      await page.getByRole('button', { name: t.confirm }).click()

      const report = page.locator('[data-quiz-state="report"]')
      await expect(report).toContainText(t.areas)
      await expect(report.locator('[data-area="backup"]')).toContainText('0')
      // One priority (backup), with the service that fixes it.
      await expect(report.locator('ol > li')).toHaveCount(1)
      await expect(report.locator(`ol a[href="/${locale}/services/cybersecurity"]`)).toBeVisible()
      const wa = decodeURIComponent((await report.locator('a[href*="wa.me"]').getAttribute('href')) ?? '')
      expect(wa).toContain('83/100')

      const [lead] = await leadsFor(email)
      expect(lead).toMatchObject({ source: 'quiz', quizScore: 83, quizBand: 'strong', emailVerified: true, locale })
      await waitForMail(email, { after, subject: /83\/100/ })

      // "Book a free assessment" carries the details over.
      await report.getByRole('link', { name: t.book }).click()
      await expect(page).toHaveURL(new RegExp(`/${locale}/free-it-assessment$`))
      await expect(page.locator('form[data-form="assessment"]').getByRole('textbox').first()).toHaveValue(`Quiz Co ${locale}`)
    })
  }

  test('the homepage section links to the quiz', async ({ page }) => {
    await page.goto(`${BASE}/en`)
    await expect(page.locator('section#health-check a[href="/en/it-health-check"]')).toBeVisible()
  })

  test('works on a phone without sideways scrolling', async ({ context }) => {
    for (const locale of ['en', 'ar']) {
      // A tab of its own: the quiz keeps its progress in sessionStorage, so the second locale in the
      // same tab would reopen at the question the first one reached, not at the start button.
      const page = await context.newPage()
      await page.setViewportSize({ width: 375, height: 812 })
      await page.goto(`${BASE}/${locale}/it-health-check`)
      await page.getByRole('button', { name: copy[locale as 'en' | 'ar'].start }).click()
      await expect(page.locator('[data-quiz-state="question"]')).toBeVisible()
      const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
      expect(sw, locale).toBeLessThanOrEqual(iw)
    }
  })
})
