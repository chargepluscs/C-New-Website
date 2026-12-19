/**
 * Plans page content, 20 Dec 2026: monthly visits, response times, tier taglines, "why step up"
 * reasons and the rebuilt comparison table. See ./plans-apply.ts.
 *
 *   npm run seed:plans
 *
 * Safe to re-run. Back up first: node scripts/backup-db.mjs <db file> <folder>
 */
import { getPayload } from 'payload'

import config from '../payload.config'
import { applyPlans } from './plans-apply'

const payload = await getPayload({ config })
await applyPlans(payload)
process.exit(0)
