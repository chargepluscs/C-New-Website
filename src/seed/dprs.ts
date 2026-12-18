/**
 * Adds the DPRS content (page, FAQs, homepage spotlight, menu and footer links, plan row and
 * plan-card highlight) to the current database. Safe to re-run: existing content is left as is.
 *
 *   npm run seed:dprs
 *
 * Real content, so it may run on any database. Back it up first:
 *   node scripts/backup-db.mjs <db file> <folder>
 */
import { getPayload } from 'payload'

import config from '../payload.config'
import { applyDprs } from './dprs-apply'

const payload = await getPayload({ config })
try {
  payload.logger.info(`[dprs] database: ${process.env.DATABASE_URL || 'file:./data/chargeplus.db'}`)
  await applyDprs(payload, (m) => payload.logger.info(`[dprs] ${m}`))
  payload.logger.info('[dprs] done')
  process.exit(0)
} catch (err) {
  console.error(err)
  process.exit(1)
}
