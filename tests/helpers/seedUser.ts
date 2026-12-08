import { getPayload } from 'payload'
import config from '../../src/payload.config.js'

export const testUser = {
  email: 'dev@payloadcms.com',
  password: 'test',
}

/**
 * Deletes the test user, and first the document locks it holds. Opening a document in the
 * admin locks it to the user for 5 minutes; if the user is deleted with the lock still in
 * place, Payload's edit view crashes on the orphaned lock ("reading 'id'") and the next run
 * within those 5 minutes fails.
 */
async function deleteTestUser(): Promise<void> {
  const payload = await getPayload({ config })
  const where = { email: { equals: testUser.email } }
  const { docs } = await payload.find({ collection: 'users', where, limit: 10, depth: 0 })
  for (const user of docs) {
    await payload.delete({
      collection: 'payload-locked-documents',
      where: { 'user.value': { equals: user.id } },
    })
  }
  await payload.delete({ collection: 'users', where })
}

/**
 * Seeds a test user for e2e admin tests.
 */
export async function seedTestUser(): Promise<void> {
  const payload = await getPayload({ config })

  // Delete existing test user if any
  await deleteTestUser()

  // Create fresh test user
  await payload.create({
    collection: 'users',
    data: { ...testUser, roles: ['admin'] },
  })
}

/**
 * Cleans up test user after tests
 */
export async function cleanupTestUser(): Promise<void> {
  await deleteTestUser()
}
