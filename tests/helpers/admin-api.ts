import type { APIRequestContext } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'

export const BASE = 'http://localhost:3000'

/**
 * A dedicated admin per spec file (admin.e2e.spec.ts creates and deletes its own user, so specs
 * running in parallel must not share one). Changes go through the REST API of the running server,
 * so its change hooks (cache purge, verification emails) run as they would for a real admin.
 */
export async function ensureAdmin(email: string, password = 'test-password-1'): Promise<void> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'users', where: { email: { equals: email } } })
  if (docs[0]) {
    await payload.update({ collection: 'users', id: docs[0].id, data: { password, roles: ['admin'] } })
  } else {
    await payload.create({ collection: 'users', data: { email, password, roles: ['admin'] } })
  }
}

export async function adminToken(
  request: APIRequestContext,
  email: string,
  password = 'test-password-1',
): Promise<string> {
  const res = await request.post(`${BASE}/api/users/login`, { data: { email, password } })
  if (!res.ok()) throw new Error(`login failed: ${res.status()} ${await res.text()}`)
  return (await res.json()).token as string
}

export async function updateSiteSettings(
  request: APIRequestContext,
  token: string,
  data: Record<string, unknown>,
): Promise<void> {
  const res = await request.post(`${BASE}/api/globals/site-settings`, {
    headers: { Authorization: `JWT ${token}` },
    data,
  })
  if (!res.ok()) throw new Error(`site-settings update failed: ${res.status()} ${await res.text()}`)
}
