# Deploying to cPanel (staging first)

The site runs as a **Node.js app** on cPanel ("Setup Node.js App", Phusion Passenger) with **SQLite** (one database file; the host has no PostgreSQL).
We build on the laptop and upload the finished bundle. cPanel never runs `npm install` or `next build`.

```
~/chargeplus-staging/          ← "Application root" in cPanel
├── start.cjs                  ← "Application startup file" (loads app/server.js)
├── package.json               ← tiny stub so the Node.js Selector is happy
├── app/                       ← Next.js standalone bundle (server.js, .next, public, node_modules)
├── tmp/restart.txt            ← touched by deploy.sh to restart Passenger
└── node_modules -> …          ← cPanel's own symlink, left alone
~/chargeplus-media/staging/    ← CMS uploads (MEDIA_DIR), outside the app so deploys never touch it
~/chargeplus-data/staging.db   ← the database (DATABASE_URL), also outside the app
~/chargeplus-backups/staging/  ← daily database copies (cron job, step 8)
```

---

## One-time setup (≈ 20 minutes, done by Osama in cPanel)

### 1. Subdomain
**Domains** (or **Subdomains**) → create `staging.chargepluscs.com`. Accept the suggested document root, e.g. `public_html/staging`.

### 2. Database folder
No database server is needed. **File Manager** → in your home folder create `chargeplus-data`.
Payload creates `staging.db` there on first start. Never put it inside `chargeplus-staging/` or
`public_html/`: a deploy would delete it, and a web folder could serve it.

### 3. Media folder
**File Manager** → in your home folder create `chargeplus-media/staging`.

### 4. Node.js app
**Setup Node.js App** → **Create Application**:

| Field | Value |
|---|---|
| Node.js version | **24.23.0** |
| Application mode | **Production** |
| Application root | `chargeplus-staging` |
| Application URL | `staging.chargepluscs.com` |
| Application startup file | `start.cjs` |

Then, under **Environment variables**, add these. They stay in cPanel only and are never sent to anyone:

| Name | Value |
|---|---|
| `DATABASE_URL` | `file:/home/CPUSER/chargeplus-data/staging.db` (full path) |
| `PAYLOAD_SECRET` | a long random string (on the laptop: `openssl rand -hex 32`) |
| `MEDIA_DIR` | `/home/CPUSER/chargeplus-media/staging` (full path) |
| `NODE_OPTIONS` | `--max-old-space-size=768` |
| `TURNSTILE_SECRET_KEY` | Turnstile secret key from Cloudflare (see `docs/CLOUDFLARE.md`). Without it, production forms refuse every submission |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | the cPanel mailbox that sends the site's email (e.g. `mail.chargepluscs.com`, `465` with `SMTP_SECURE=true`, or `587`) |
| `MAIL_FROM` | `Charge+ <no-reply@chargepluscs.com>` (an address of that mailbox's domain, so SPF/DKIM pass) |
| `FALLBACK_NOTIFY_EMAIL` | where form emails go if a form has no verified recipient, e.g. `info@chargepluscs.com`. Leads are saved in the admin either way |
| `BEHIND_CLOUDFLARE` | `true`, only after the origin lock in `docs/CLOUDFLARE.md` step 6 is in place |

Click **Create** or **Save**. Don't click "Run NPM Install"; the bundle brings its own dependencies.

### 5. SSH key for deploys
On the laptop:
```bash
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_chargeplus_cpanel -C "chargeplus deploy"
```
In cPanel go to **SSH Access** → **Manage SSH Keys** → **Import Key**. Paste the **.pub** file's contents, then click **Manage** → **Authorize**.

Test it:
```bash
ssh -i ~/.ssh/id_ed25519_chargeplus_cpanel CPUSER@chargepluscs.com 'uname -a; ldd --version | head -1'
```
Your host may use a different SSH port or hostname; it's shown in cPanel's sidebar or the SSH Access page.

### 6. Local deploy config
```bash
cp deploy/staging.env.example deploy/staging.env
```
Fill in `SSH_HOST`, `SSH_PORT`, `SSH_USER`, `REMOTE_APP_ROOT=chargeplus-staging`, and `NEXT_PUBLIC_SERVER_URL=https://staging.chargepluscs.com`.

### 7. (Optional) Password-protect staging
**Directory Privacy** → `public_html/staging` → enable it and add a user. The site already sends `noindex`.

### 8. Database backups
**Cron Jobs** → add a job, **Once Per Day**. Use the "Enter to the virtual environment" command shown
at the top of the app's page in **Setup Node.js App** (it starts with `source /home/CPUSER/nodevenv/...`):
```bash
source /home/CPUSER/nodevenv/chargeplus-staging/24/bin/activate && node /home/CPUSER/chargeplus-staging/app/backup-db.mjs /home/CPUSER/chargeplus-data/staging.db /home/CPUSER/chargeplus-backups/staging 14
```
It copies the database safely while the site runs, checks the copy, and keeps the newest 14.
Download one now and then (or include `chargeplus-backups` and `chargeplus-media` in cPanel's own
backups), since a copy on the same server doesn't survive losing the server.

**Restore:** stop the app in Setup Node.js App, replace `staging.db` with a backup (and delete any
`staging.db-wal` / `staging.db-shm` next to it), then start the app.

---

## Every deploy
```bash
export PATH=$HOME/.local/node24/bin:$PATH
scripts/deploy.sh staging
```
The script:
1. builds with the staging URL
2. assembles `.deploy/staging/`
3. rsyncs it to the server (your cPanel `node_modules` symlink, `tmp/` and logs are protected)
4. restarts Passenger
5. calls `https://staging.chargepluscs.com/healthz`

**First start:** Payload applies the database migrations automatically (`prodMigrations`). Then open `/admin` and create the first admin user.

`DRY_RUN=1 scripts/deploy.sh staging` builds and assembles without uploading.

## What `/healthz` proves (the Phase 0 trial)
| Check | Meaning if it fails |
|---|---|
| `database.ok` | `DATABASE_URL` is wrong, the `chargeplus-data` folder doesn't exist, or the app can't write to it. If `detail` mentions `libsql`, the SQLite binary doesn't fit the server: send me the text |
| `sharp.ok` | The image library binary doesn't fit the server's system libraries (glibc). Send me the `detail` text; the fallback is `@img/sharp-wasm32` |
| `rssMb` | Memory in use. If cPanel kills the app, compare this with the account's RAM limit |

Also check by hand:
- Upload an image in `/admin` → Media. That tests MEDIA_DIR permissions and sharp resizing.
- Restart the app twice from cPanel. It should come back within a few seconds.

## Troubleshooting
- **503 or "Incomplete response":** read `~/chargeplus-staging/stderr.log` (or the log path shown in Setup Node.js App).
- **"Cannot find module './app/server.js'":** the upload didn't complete; run the deploy again.
- **Changed environment variables:** save them in cPanel, then **Restart** the app.
- **Roll back:** re-deploy the previous git commit (`git checkout <sha> && scripts/deploy.sh staging`).
