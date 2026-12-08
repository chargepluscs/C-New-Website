import { getPayload, Payload } from 'payload'
import config from '@/payload.config'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

/**
 * Role-based access: anonymous visitors, editors and admins. Uses throwaway users and
 * leaves the content collections untouched (no revalidation side effects).
 */
let payload: Payload
const emails = {
  admin: 'access-admin@test.local',
  editor: 'access-editor@test.local',
}
type U = Awaited<ReturnType<Payload['create']>> & { collection: 'users' }
const users: Record<'admin' | 'editor', U> = {} as never

async function removeTestUsers() {
  await payload.delete({ collection: 'users', where: { email: { in: Object.values(emails) } } })
}

describe('Access control', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    await removeTestUsers()
    for (const role of ['admin', 'editor'] as const) {
      const doc = await payload.create({
        collection: 'users',
        data: { email: emails[role], password: 'test-password-1', roles: [role] },
      })
      users[role] = { ...doc, collection: 'users' } as U
    }
  })

  afterAll(async () => {
    await removeTestUsers()
  })

  it('anyone can read published content', async () => {
    const res = await payload.find({ collection: 'services', overrideAccess: false, limit: 1 })
    expect(res.docs.length).toBeGreaterThan(0)
  })

  it('anonymous visitors cannot write content or read leads and users', async () => {
    await expect(
      payload.create({
        collection: 'faqs',
        overrideAccess: false,
        data: { question: 'x', answer: undefined } as never,
      }),
    ).rejects.toThrow()
    await expect(payload.find({ collection: 'leads', overrideAccess: false })).rejects.toThrow()
    await expect(payload.find({ collection: 'users', overrideAccess: false })).rejects.toThrow()
  })

  it('editors can read leads but not update site settings', async () => {
    const leads = await payload.find({
      collection: 'leads',
      overrideAccess: false,
      user: users.editor,
    })
    expect(leads).toBeDefined()
    await expect(
      payload.updateGlobal({
        slug: 'site-settings',
        overrideAccess: false,
        user: users.editor,
        data: { email: 'nope@test.local' },
      }),
    ).rejects.toThrow()
  })

  it('editors only see themselves in users and cannot promote themselves', async () => {
    const res = await payload.find({
      collection: 'users',
      overrideAccess: false,
      user: users.editor,
    })
    expect(res.docs.map((d) => d.email)).toEqual([emails.editor])

    const updated = await payload.update({
      collection: 'users',
      id: users.editor.id,
      overrideAccess: false,
      user: users.editor,
      data: { roles: ['admin'] },
    })
    // Field-level access silently drops the change.
    expect(updated.roles).toEqual(['editor'])
  })

  it('admins see every user', async () => {
    const res = await payload.find({
      collection: 'users',
      overrideAccess: false,
      user: users.admin,
      where: { email: { in: Object.values(emails) } },
    })
    expect(res.totalDocs).toBe(2)
  })

  it('drafts are hidden from the public but visible to staff', async () => {
    const draft = await payload.create({
      collection: 'pages',
      draft: true,
      data: { title: 'Access test draft', slug: 'access-test-draft', _status: 'draft' },
      context: { disableRevalidate: true },
    })
    try {
      const where = { slug: { equals: 'access-test-draft' } }
      const pub = await payload.find({ collection: 'pages', overrideAccess: false, where })
      expect(pub.totalDocs).toBe(0)
      const staff = await payload.find({
        collection: 'pages',
        overrideAccess: false,
        user: users.editor,
        draft: true,
        where,
      })
      expect(staff.totalDocs).toBe(1)
    } finally {
      await payload.delete({
        collection: 'pages',
        id: draft.id,
        context: { disableRevalidate: true },
      })
    }
  })
})
