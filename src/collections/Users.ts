import type { CollectionConfig } from 'payload'

import { adminOrSelf, hasRole, isAdmin, isAdminField } from '../access'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'roles'],
    group: 'Admin',
  },
  auth: {
    // Lock the account for 10 minutes after 5 failed sign-ins.
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    // Sign-in cookie only over HTTPS once the site is served over HTTPS (Cloudflare Full strict).
    cookies: {
      secure: (process.env.NEXT_PUBLIC_SERVER_URL || '').startsWith('https://'),
      sameSite: 'Lax',
    },
  },
  access: {
    // Only staff can open the admin panel.
    admin: ({ req: { user } }) => hasRole(user as never, 'admin', 'editor'),
    read: adminOrSelf,
    // The very first user can be created from the admin's "create first user" screen.
    create: async ({ req }) => {
      if (hasRole(req.user as never, 'admin')) return true
      const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
      return totalDocs === 0
    },
    update: adminOrSelf,
    delete: isAdmin,
    unlock: isAdmin,
  },
  hooks: {
    beforeDelete: [
      // Removing a person also ends their Claude access: connections and API keys.
      async ({ id, req }) => {
        const where = { user: { equals: id } }
        await req.payload.delete({ collection: 'mcp-connections', where, req })
        await req.payload.delete({ collection: 'payload-mcp-api-keys', where, req })
      },
    ],
    beforeChange: [
      // The first account is always an admin, so nobody gets locked out of user management.
      async ({ data, operation, req }) => {
        if (operation === 'create') {
          const { totalDocs } = await req.payload.count({
            collection: 'users',
            overrideAccess: true,
          })
          if (totalDocs === 0) data.roles = ['admin']
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text' },
    {
      name: 'roles',
      type: 'select',
      hasMany: true,
      required: true,
      saveToJWT: true,
      defaultValue: ['editor'],
      options: [
        { label: 'Admin (users, settings, everything)', value: 'admin' },
        { label: 'Editor (content)', value: 'editor' },
      ],
      access: {
        // Editors can't promote themselves; only admins assign roles.
        create: isAdminField,
        update: isAdminField,
      },
    },
  ],
}
