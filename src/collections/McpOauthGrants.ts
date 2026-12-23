import type { CollectionConfig } from 'payload'

/**
 * Authorization codes, access tokens and refresh tokens behind the Claude connections
 * (src/lib/mcp-oauth/store.ts). Only SHA-256 hashes are stored. Hidden from the admin and closed
 * to the API: only server code touches it.
 */
export const McpOauthGrants: CollectionConfig = {
  slug: 'mcp-oauth-grants',
  admin: { hidden: true },
  access: { read: () => false, create: () => false, update: () => false, delete: () => false },
  lockDocuments: false,
  fields: [
    { name: 'hash', type: 'text', required: true, unique: true, index: true },
    {
      name: 'kind',
      type: 'select',
      required: true,
      options: ['code', 'access', 'refresh'].map((v) => ({ label: v, value: v })),
    },
    { name: 'clientId', type: 'text', required: true },
    { name: 'expiresAt', type: 'date', required: true, index: true },
    /** Codes and refresh tokens work once. */
    { name: 'usedAt', type: 'date' },
    /** Tokens: the connection they belong to. Codes: the connection made from them. */
    { name: 'connection', type: 'relationship', relationTo: 'mcp-connections', index: true },
    // Codes only
    { name: 'user', type: 'relationship', relationTo: 'users', index: true },
    { name: 'app', type: 'text' },
    { name: 'redirectUri', type: 'text' },
    { name: 'codeChallenge', type: 'text' },
  ],
}
