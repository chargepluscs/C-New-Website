import { createHash } from 'crypto'

import { sql } from '@payloadcms/db-sqlite'
import type { Payload } from 'payload'

/**
 * Fixed-window rate limiter stored in the database (collection `rate-limits`). One atomic upsert
 * per hit, so concurrent requests in different processes can't both slip under the limit.
 * Times are ISO strings (how Payload stores dates in SQLite), so they compare as text.
 */

export type Limit = {
  /** What is limited, e.g. `form:contact:ip:41.1.1.1`. Hashed before it is stored. */
  key: string
  max: number
  windowSeconds: number
}

export type LimitResult = { ok: true } | { ok: false; retryAfterSeconds: number; key: string }

const hash = (key: string) => createHash('sha256').update(key).digest('hex')

type Db = { drizzle: { run: (q: unknown) => Promise<{ rows: Record<string, unknown>[] }> } }

/** Count one hit against each limit; refused if any is over. Every limit is counted either way. */
export async function hitLimits(payload: Payload, limits: Limit[]): Promise<LimitResult> {
  const db = payload.db as unknown as Db
  let refused: LimitResult = { ok: true }
  for (const l of limits) {
    const window = Math.max(1, Math.round(l.windowSeconds))
    const now = Date.now()
    const nowIso = new Date(now).toISOString()
    const expired = new Date(now - window * 1000).toISOString()
    const res = await db.drizzle.run(sql`
      INSERT INTO "rate_limits" ("key", "count", "window_start", "updated_at", "created_at")
      VALUES (${hash(l.key)}, 1, ${nowIso}, ${nowIso}, ${nowIso})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "rate_limits"."window_start" < ${expired}
                       THEN 1 ELSE "rate_limits"."count" + 1 END,
        "window_start" = CASE WHEN "rate_limits"."window_start" < ${expired}
                       THEN ${nowIso} ELSE "rate_limits"."window_start" END,
        "updated_at" = ${nowIso}
      RETURNING "count", "window_start"
    `)
    const row = res.rows[0] ?? {}
    if (Number(row.count) > l.max && refused.ok) {
      const resetsAt = Date.parse(String(row.window_start)) + window * 1000
      refused = { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((resetsAt - now) / 1000)), key: l.key }
    }
  }
  // Now and then, drop counters whose window ended long ago.
  if (Math.random() < 0.02) {
    const old = new Date(Date.now() - 2 * 86400 * 1000).toISOString()
    await db.drizzle.run(sql`DELETE FROM "rate_limits" WHERE "window_start" < ${old}`).catch(() => undefined)
  }
  return refused
}

/** Tests only: forget the counters for these keys. */
export async function resetLimits(payload: Payload, keys: string[]): Promise<void> {
  const db = payload.db as unknown as Db
  for (const k of keys) {
    await db.drizzle.run(sql`DELETE FROM "rate_limits" WHERE "key" = ${hash(k)}`)
  }
}
