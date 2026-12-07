# Charge+ website (chargepluscs.com)

Next.js 16 + Payload CMS 3 + PostgreSQL. English/Arabic (next-intl, `/en` · `/ar`). Hosted on cPanel ("Setup Node.js App").

Plan: `../NEW_WEBSITE_PLAN.md` · Deploy guide: [`docs/DEPLOY_CPANEL.md`](docs/DEPLOY_CPANEL.md)

## Local development
```bash
export PATH=$HOME/.local/node24/bin:$PATH   # Node 24.23 (matches cPanel)
docker start chargeplus-web-db              # Postgres 16 on 127.0.0.1:5434
npm run dev                                 # http://localhost:3000/en  ·  /admin
```
`.env` holds local settings (see `.env.example`).

## Useful commands
| Command | What it does |
|---|---|
| `npm run generate:types` | Regenerate `src/payload-types.ts` after changing collections |
| `npm run generate:importmap` | Regenerate the admin import map after adding admin components |
| `npm run payload -- migrate:create <name>` | Create a DB migration after schema changes (**required** before deploying them) |
| `npm run build` | Production build (standalone output) |
| `scripts/deploy.sh staging` | Build + upload + restart + health check |

## Layout
```
src/app/(frontend)/[locale]/   public site (EN/AR)
src/app/(payload)/             Payload admin + REST/GraphQL API
src/app/healthz/               deployment health check
src/collections/               Payload collections
src/i18n/  messages/           next-intl routing + UI strings
src/migrations/                committed DB migrations (run automatically in production)
src/fonts/                     self-hosted fonts (Inter, Instrument Serif, IBM Plex Sans Arabic)
scripts/  deploy/  docs/       deployment
```
