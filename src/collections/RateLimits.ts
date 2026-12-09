import type { CollectionConfig } from 'payload'

/**
 * Counters for src/lib/forms/rate-limit.ts. A table in Postgres, so limits hold across every
 * Passenger process. Keys are SHA-256 hashes (no IPs or emails stored). Not shown in the admin
 * and not reachable through the API.
 */
export const RateLimits: CollectionConfig = {
  slug: 'rate-limits',
  admin: { hidden: true },
  access: { read: () => false, create: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'key', type: 'text', required: true, unique: true, index: true },
    { name: 'count', type: 'number', required: true, defaultValue: 0 },
    { name: 'windowStart', type: 'date', required: true },
  ],
}
