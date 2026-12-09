# Claude Code

This project uses the Payload CMS skill at `.claude/skills/payload/`.
Start with `.claude/skills/payload/SKILL.md` for a quick reference, then see `.claude/skills/payload/reference/` for detailed docs.

## Project notes
- Use Node 24 from `~/.local/node24/bin` (system Node 22.22 is too old for Payload 3.94). npm, not pnpm.
- Local Postgres: docker container `chargeplus-web-db` on 127.0.0.1:5434. Dev uses schema push; **any schema change needs `npm run payload -- migrate:create <name>`** — production only applies committed migrations (`prodMigrations`).
- Deploy target is cPanel/Passenger: `output: 'standalone'`, bundle under `app/`, `start.cjs` entry. See `docs/DEPLOY_CPANEL.md`. Never put secrets in `deploy/*.env` or the bundle.
- `NEXT_PUBLIC_*` and `SITE_INDEXABLE` are baked in at build time (pages are prerendered) — build per environment.
- Design tokens live in `src/app/(frontend)/globals.css` (`@theme`). Use logical Tailwind utilities (`ms-/me-/start/end`) so Arabic RTL works.
- Plan of record: `../NEW_WEBSITE_PLAN.md`.
- Production sits behind Cloudflare (free plan): see `docs/CLOUDFLARE.md`. Security headers and the CSP are in `src/lib/security-headers.ts`, so add any new third-party script domain there. Use `clientIp()`/`visitorCountry()` from `src/lib/request-info.ts` and `verifyTurnstile()` from `src/lib/turnstile.ts` on every public form and the assistant.
