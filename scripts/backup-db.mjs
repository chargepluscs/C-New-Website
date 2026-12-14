#!/usr/bin/env node
// Safe copy of the SQLite database while the site keeps running (VACUUM INTO reads one consistent
// snapshot, WAL included), then keeps only the newest N copies.
//
//   node backup-db.mjs <database file> <backup folder> [copies to keep, default 14]
//
// On the server deploy.sh places this file at app/backup-db.mjs, next to the bundle's
// node_modules. Run it from a daily cPanel cron job (docs/DEPLOY_CPANEL.md, "Database backups").
import { createClient } from '@libsql/client'
import fs from 'node:fs'
import path from 'node:path'

const [dbArg, outArg, keepArg] = process.argv.slice(2)
if (!dbArg || !outArg) {
  console.error('usage: node backup-db.mjs <database file> <backup folder> [copies to keep]')
  process.exit(1)
}
const dbFile = path.resolve(dbArg.replace(/^file:/, ''))
const outDir = path.resolve(outArg)
const keep = Math.max(1, Number(keepArg) || 14)
if (!fs.existsSync(dbFile)) {
  console.error(`no database at ${dbFile}`)
  process.exit(1)
}

fs.mkdirSync(outDir, { recursive: true })
const base = path.basename(dbFile).replace(/\.(db|sqlite3?)$/, '')
const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
const target = path.join(outDir, `${base}-${stamp}.db`)

const db = createClient({ url: `file:${dbFile}` })
await db.execute({ sql: 'PRAGMA busy_timeout = 10000', args: [] })
await db.execute({ sql: 'VACUUM INTO ?', args: [target] })
db.close()

const copy = createClient({ url: `file:${target}` })
const check = (await copy.execute('PRAGMA integrity_check')).rows[0]?.integrity_check
copy.close()
if (check !== 'ok') {
  console.error(`backup ${target} failed the integrity check: ${check}`)
  process.exit(1)
}

const old = fs
  .readdirSync(outDir)
  .filter((f) => f.startsWith(`${base}-`) && f.endsWith('.db'))
  .sort()
  .slice(0, -keep)
for (const f of old) fs.unlinkSync(path.join(outDir, f))
console.log(`backed up to ${target} (${(fs.statSync(target).size / 1024).toFixed(0)} KB), removed ${old.length} old copies`)
