import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'
import { adminToken, BASE, ensureAdmin } from '../helpers/admin-api'
import { codeIn, waitForMail } from '../helpers/mailpit'

/** §8.1 H.2: recipient addresses are verified with a code entered in the admin. */
const ADMIN = 'e2e-recipients@chargeplus.test'
const EDITOR = 'e2e-recipients-editor@chargeplus.test'
const stamp = Date.now()
const created: number[] = []

test.describe.serial('Recipient emails', () => {
  let token: string

  test.beforeAll(async ({ request }) => {
    await ensureAdmin(ADMIN)
    token = await adminToken(request, ADMIN)
    const payload = await getPayload({ config })
    const { docs } = await payload.find({ collection: 'users', where: { email: { equals: EDITOR } } })
    if (!docs[0]) {
      await payload.create({ collection: 'users', data: { email: EDITOR, password: 'test-password-1', roles: ['editor'] } })
    }
  })

  test.afterAll(async () => {
    const payload = await getPayload({ config })
    if (created.length) await payload.delete({ collection: 'recipient-emails', where: { id: { in: created } }, overrideAccess: true })
  })

  const create = async (request: import('@playwright/test').APIRequestContext, email: string, auth = token) =>
    request.post(`${BASE}/api/recipient-emails`, { headers: { Authorization: `JWT ${auth}` }, data: { email, label: 'e2e' } })

  test('API: pending until the emailed code is entered', async ({ request }) => {
    const email = `recipient-api-${stamp}@chargeplus.test`
    const after = new Date()
    const res = await create(request, email)
    expect(res.status()).toBe(201)
    const { doc } = await res.json()
    created.push(doc.id)
    expect(doc.status).toBe('pending')

    const code = codeIn(await waitForMail(email, { after }))!
    const auth = { Authorization: `JWT ${token}` }
    const wrong = await request.post(`${BASE}/api/recipient-emails/${doc.id}/verify`, {
      headers: auth,
      data: { code: code === '000000' ? '111111' : '000000' },
    })
    expect(wrong.status()).toBe(400)
    expect((await wrong.json()).error).toContain('4 tries left')

    const ok = await request.post(`${BASE}/api/recipient-emails/${doc.id}/verify`, { headers: auth, data: { code } })
    expect(ok.status()).toBe(200)
    const after2 = await (await request.get(`${BASE}/api/recipient-emails/${doc.id}`, { headers: auth })).json()
    expect(after2).toMatchObject({ status: 'verified', verifiedBy: ADMIN })
  })

  test('editors cannot add addresses', async ({ request }) => {
    const editorToken = await adminToken(request, EDITOR)
    const res = await create(request, `recipient-editor-${stamp}@chargeplus.test`, editorToken)
    expect(res.status()).toBe(403)
  })

  test('admin UI: enter the code in the recipient form', async ({ page }) => {
    const email = `recipient-ui-${stamp}@chargeplus.test`
    const after = new Date()
    const res = await create(page.request, email)
    const { doc } = await res.json()
    created.push(doc.id)
    const code = codeIn(await waitForMail(email, { after }))!

    await page.request.post(`${BASE}/api/users/login`, { data: { email: ADMIN, password: 'test-password-1' } })
    await page.goto(`${BASE}/admin/collections/recipient-emails/${doc.id}`)
    const box = page.locator('[data-recipient-verify]')
    await expect(box).toContainText('Not verified yet')
    await box.getByPlaceholder('6-digit code').fill(code)
    await box.getByRole('button', { name: 'Verify' }).click()
    await expect(page.getByText('Verified. Forms can send to this address.')).toBeVisible({ timeout: 15_000 })
  })
})
