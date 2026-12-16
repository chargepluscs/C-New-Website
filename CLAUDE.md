# Claude Code

This project uses the Payload CMS skill at `.claude/skills/payload/`.
Start with `.claude/skills/payload/SKILL.md` for a quick reference, then see `.claude/skills/payload/reference/` for detailed docs.

## Project notes
- Use Node 24 from `~/.local/node24/bin` (system Node 22.22 is too old for Payload 3.94). npm, not pnpm.
- Database: SQLite via `@payloadcms/db-sqlite` (the host has no PostgreSQL). Local file `data/chargeplus.db` (git-ignored; `DATABASE_URL=file:./data/chargeplus.db`). Raw SQL must be SQLite syntax, and dates are stored as ISO text. Don't enable SQLite transactions. Dev uses schema push; **any schema change needs `npm run payload -- migrate:create <name>`** — production only applies committed migrations (`prodMigrations`).
- Deploy target is cPanel/Passenger: `output: 'standalone'`, bundle under `app/`, `start.cjs` entry. See `docs/DEPLOY_CPANEL.md`. Never put secrets in `deploy/*.env` or the bundle.
- `NEXT_PUBLIC_*` and `SITE_INDEXABLE` are baked in at build time (pages are prerendered) — build per environment.
- Generated SQLite migrations need reading before use: when drizzle rebuilds a table it may SELECT a new column from the old table, and it may turn `PRAGMA foreign_keys=ON` back on mid-migration, which cascade-deletes child rows (`*_locales`, `*_rels`). Test on a copy made with `node scripts/backup-db.mjs <db> <folder>` (WAL mode: never `cp` the db file).
- Old-site import: `npm run old-site:import -- [--dry-run]` (see `docs/OLD_SITE_MIGRATION.md`); it never touches the logo, icon, favicon or Site Settings.
- Design tokens live in `src/app/(frontend)/globals.css` (`@theme`). Use logical Tailwind utilities (`ms-/me-/start/end`) so Arabic RTL works.
- Plan of record: `../NEW_WEBSITE_PLAN.md`.
- Production sits behind Cloudflare (free plan): see `docs/CLOUDFLARE.md`. Security headers and the CSP are in `src/lib/security-headers.ts`, so add any new third-party script domain there. Use `clientIp()`/`visitorCountry()` from `src/lib/request-info.ts` and `verifyTurnstile()` from `src/lib/turnstile.ts` on every public form and the assistant.
- Forms: one `FormDefinition` per form in `src/lib/forms/` (Zod schema shared by browser and server, `submitForm` server action, `FormKit` client shell). Local mail goes to Mailpit (`npm run mailpit`, UI http://127.0.0.1:8025); int/e2e form tests need it running.
- AI assistant (Claude Haiku 5.5, `ANTHROPIC_MODEL`): `src/lib/assistant/` (CMS lookups, tools, prompt, tool loop), `src/app/api/assistant/route.ts` (streams JSON lines), `src/components/assistant/` (panel). The model gets no site content up front; it calls lookup tools per question. Tests replace the model with a scripted fake (`tests/int/assistant.int.spec.ts`). `npm run assistant:coverage` asks the real model the questions in `src/lib/assistant/coverage/questions.ts` and writes `reports/assistant-coverage.md` (costs about $0.01).
- e2e without Playwright's own Chromium: `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`.
