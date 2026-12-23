import type { Access, CollectionConfig } from 'payload'

import { hasRole } from '../access'

/** Admins see and revoke everyone's; other people only their own. */
export const adminOrOwner: Access = ({ req: { user } }) => {
  if (user?.collection !== 'users') return false
  if (hasRole(user as never, 'admin')) return true
  return { user: { equals: user.id } }
}

/**
 * Claude apps that staff connected by signing in (src/lib/mcp-oauth, docs/MCP_DATA_ENTRY.md).
 * One row per connection. Deleting a row revokes it at once. Rows are only made by the sign-in
 * flow, so nobody can create or edit one here.
 */
export const McpConnections: CollectionConfig = {
  slug: 'mcp-connections',
  labels: { singular: 'Claude connection', plural: 'Claude connections' },
  admin: {
    group: 'Admin',
    useAsTitle: 'app',
    defaultColumns: ['app', 'user', 'createdAt', 'lastUsedAt'],
    description:
      'Claude apps connected to this website by signing in. Delete one to disconnect it immediately.',
  },
  access: { read: adminOrOwner, delete: adminOrOwner, create: () => false, update: () => false },
  // Nothing to edit, and it keeps this table out of payload_locked_documents_rels.
  lockDocuments: false,
  hooks: {
    beforeDelete: [
      async ({ id, req }) => {
        await req.payload.delete({
          collection: 'mcp-oauth-grants',
          where: { connection: { equals: id } },
          req,
        })
      },
    ],
  },
  fields: [
    { name: 'app', type: 'text', required: true },
    // Not `required`: a NOT NULL column would block deleting the user. No user = no access.
    { name: 'user', type: 'relationship', relationTo: 'users', index: true },
    { name: 'lastUsedAt', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
    {
      name: 'expiresAt',
      type: 'date',
      required: true,
      index: true,
      admin: { description: 'Moves forward each time the connection is used.' },
    },
  ],
}
