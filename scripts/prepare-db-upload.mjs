#!/usr/bin/env node
// Makes an upload-ready copy of the laptop database for a server's first start.
//
//   node scripts/prepare-db-upload.mjs [database file, default data/chargeplus.db] [output folder, default data/backups]
//
// The laptop runs Payload in dev mode, which builds the tables directly ("schema push") and marks
// the database with a "dev" migration. A server started on such a copy stops at Payload's
// "you've run in dev mode … proceed?" prompt (nobody can answer it, so the app exits), and it
// would also try to create tables the copy already has. This script:
//   1. takes a consistent snapshot (VACUUM INTO, like backup-db.mjs; never `cp` a WAL database),
//   2. removes the "dev" marker,
//   3. records every migration in src/migrations as already applied, because the laptop's tables
//      and content already include them.
// Run it right before uploading, after the laptop content is final.
import { createClient } from '@libsql/client'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dbFile = path.resolve(process.argv[2] ?? path.join(root, 'data/chargeplus.db'))
const outDir = path.resolve(process.argv[3] ?? path.join(root, 'data/backups'))
if (!fs.existsSync(dbFile)) {
  console.error(`no database at ${dbFile}`)
  process.exit(1)
}

const migrationNames = fs
  .readdirSync(path.join(root, 'src/migrations'))
  .filter((f) => /^\d{8}_\d{6}_.+\.ts$/.test(f))
  .map((f) => f.replace(/\.ts$/, ''))
  .sort()

fs.mkdirSync(outDir, { recursive: true })
const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
const target = path.join(outDir, `upload-${stamp}.db`)

const src = createClient({ url: `file:${dbFile}` })
await src.execute({ sql: 'PRAGMA busy_timeout = 10000', args: [] })
await src.execute({ sql: 'VACUUM INTO ?', args: [target] })
src.close()

const db = createClient({ url: `file:${target}` })
await db.execute("DELETE FROM payload_migrations WHERE batch = -1 OR name = 'dev'")
const done = new Set((await db.execute('SELECT name FROM payload_migrations')).rows.map((r) => r.name))
const batch = Number((await db.execute('SELECT MAX(batch) AS b FROM payload_migrations')).rows[0]?.b ?? 0) + 1
const now = new Date().toISOString()
const added = []
for (const name of migrationNames) {
  if (done.has(name)) continue
  await db.execute({
    sql: 'INSERT INTO payload_migrations (name, batch, updated_at, created_at) VALUES (?, ?, ?, ?)',
    args: [name, batch, now, now],
  })
  added.push(name)
}
const check = (await db.execute('PRAGMA integrity_check')).rows[0]?.integrity_check
db.close()
if (check !== 'ok') {
  console.error(`${target} failed the integrity check: ${check}`)
  process.exit(1)
}

console.log(`upload copy: ${target} (${(fs.statSync(target).size / 1024).toFixed(0)} KB)`)
console.log(added.length ? `marked as applied: ${added.join(', ')}` : 'all migrations were already recorded')
console.log('Upload it together with the media/ folder (see docs/DEPLOY_CPANEL.md).')
