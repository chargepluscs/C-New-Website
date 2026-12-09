# Cloudflare (free plan) in front of chargepluscs.com

Cloudflare sits between visitors and the cPanel server. It hides the server's IP and absorbs
attacks, filters bad traffic, caches static files and handles HTTPS at the edge. The site code is
already prepared (see "What the code does" at the end). This guide covers the dashboard side.

Do steps 1–5 when DNS moves to Cloudflare. Do step 6 once everything works through Cloudflare.

---

## 1. Add the site and move DNS

1. Cloudflare dashboard → **Add a domain** → `chargepluscs.com` → **Free** plan.
2. Check the imported DNS records against cPanel → **Zone Editor** before switching nameservers.
3. Set each record's proxy status:

| Record | Proxy |
|---|---|
| `chargepluscs.com`, `www`, `staging` (A/CNAME) | **Proxied** (orange cloud) |
| `odoo8` (help desk) | Proxied if it's on HTTPS with a valid certificate; otherwise DNS only |
| `mail`, `webmail`, `cpanel`, `whm`, `ftp`, `autodiscover`, `autoconfig` | **DNS only** (grey cloud) |
| MX, SPF/DKIM/DMARC TXT records | (no proxy option, keep as they are) |

   Mail must stay **DNS only**: Cloudflare's free proxy carries only web traffic.
4. Change the nameservers at the domain registrar to the two Cloudflare gives you. Wait for
   "Active".

> A DNS-only `mail` record shows the server's real IP. That's normal on shared hosting. Step 6
> stops anyone from using that IP to get around Cloudflare for the website.

## 2. SSL/TLS

- **SSL/TLS → Overview → Full (strict)**. Never "Flexible": it leaves Cloudflare-to-server traffic
  unencrypted and causes redirect loops.
- **Origin certificate:** SSL/TLS → Origin Server → **Create certificate** (RSA, hosts
  `chargepluscs.com, *.chargepluscs.com`, 15 years). Install it in cPanel → **SSL/TLS → Manage SSL
  sites** for each site domain. We use this instead of AutoSSL because the step 6 lock blocks
  AutoSSL's validation checks.
- **Edge Certificates:** Always Use HTTPS **on**, Minimum TLS **1.2**, TLS 1.3 **on**, Automatic
  HTTPS Rewrites **on**.
- **HSTS: leave it off in Cloudflare.** The site already sends it (one year, subdomains, no
  preload).

## 3. Speed settings that break the site: turn off

| Setting | Where | Why |
|---|---|---|
| **Rocket Loader** | Speed → Optimization → Content | Rewrites `<script>` tags. Breaks React and is blocked by the CSP |
| **Email Address Obfuscation** | Scrape Shield | Rewrites `mailto:` links in the HTML. React sees different markup and the page errors |
| Server-side Excludes | Scrape Shield | Changes HTML; same problem |

Leave Brotli, HTTP/2, HTTP/3 and Early Hints on.

## 4. Caching

Cloudflare's default is fine: it caches files with extensions (`/_next/static/*`, images, fonts,
`/api/media/file/*`) and never caches HTML pages. Add **Caching → Cache Rules → Bypass cache**
for:

```
(http.request.uri.path wildcard "/admin*")
or (http.request.uri.path wildcard "/api/*" and not http.request.uri.path wildcard "/api/media/file/*")
or (http.request.uri.path eq "/healthz")
```

Browser Cache TTL: **Respect existing headers**.

> Gated guide PDFs: anything under `/api/media/file/` is public and cached at the edge. When the
> guide gate is built in Phase 3, gated PDFs will be served from a separate download route that
> isn't cached.

## 5. Security

**Security → Settings**
- Security level: **Medium**. Browser Integrity Check: **on**. Challenge passage: **30 min**.
- **Bot Fight Mode: on.** After turning it on, run a deploy: `scripts/deploy.sh` checks
  `/healthz` with curl. If that gets challenged, turn Bot Fight Mode off; Turnstile and the
  rules below still protect the forms.
- Leave "Block AI bots" **off** for now: AI search engines help people find the site. Decide after
  launch.
- The free managed ruleset and DDoS protection are on automatically.

**Security → WAF → Custom rules** (the free plan allows 5)

1. **Admin: only Egypt and the Gulf, with a challenge**: Action *Managed Challenge*
   ```
   (http.request.uri.path wildcard "/admin*" and not ip.src.country in {"EG" "SA" "AE" "KW" "QA" "BH" "OM"})
   ```
   Add the countries staff work from. Use *Block* instead if nobody ever signs in from abroad.
2. **Block scanners**: Action *Block*
   ```
   (http.request.uri.path contains "wp-") or (http.request.uri.path contains "xmlrpc")
   or (http.request.uri.path contains "/.env") or (http.request.uri.path contains "/.git")
   or (http.request.uri.path contains "phpmyadmin") or (http.request.uri.path contains "cgi-bin")
   or (ends_with(http.request.uri.path, ".php"))
   ```
3. **Keep the staging site private** (optional): *Managed Challenge* on
   `http.host eq "staging.chargepluscs.com"`. Cloudflare Zero Trust Access (free for up to 50
   users) can require an email code instead.

**Security → WAF → Rate limiting rules** (the free plan allows 1)
- Sign-in protection: when `http.request.uri.path eq "/api/users/login"` and method `POST`,
  **5 requests per 10 seconds per IP → Block for 10 seconds**. Payload also locks an account for
  10 minutes after 5 failed sign-ins.

**Turnstile** (Cloudflare dashboard → Turnstile → Add widget)
- Hostnames: `chargepluscs.com`, `www.chargepluscs.com`, `staging.chargepluscs.com`. Mode:
  **Managed**.
- Site key → `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in `deploy/<env>.env` (it's added to the build).
- Secret key → `TURNSTILE_SECRET_KEY` in cPanel → Setup Node.js App → Environment variables.
- Must be set before the forms go live: in production, without a secret key every form submission
  is rejected.

**Optional, free**
- **Web Analytics** (cookieless, no consent banner needed): turn on for the site. The CSP already
  allows its script.
- **Notifications**: DDoS attack alerts and SSL certificate alerts to info@chargepluscs.com.
- **Email → DMARC Management**: reports on who sends email as chargepluscs.com.

## 6. Lock the server to Cloudflare (once steps 1–5 work)

Until this step, anyone who finds the server's IP can reach the site directly and skip every rule
above. Add this to the top of the `.htaccess` in each site domain's document root (cPanel → File
Manager; turn on "Show hidden files"):

```apache
# Only Cloudflare may reach the website. List: https://www.cloudflare.com/ips/
<RequireAny>
  Require ip 173.245.48.0/20 103.21.244.0/22 103.22.200.0/22 103.31.4.0/22
  Require ip 141.101.64.0/18 108.162.192.0/18 190.93.240.0/20 188.114.96.0/20
  Require ip 197.234.240.0/22 198.41.128.0/17 162.158.0.0/15 104.16.0.0/13
  Require ip 104.24.0.0/14 172.64.0.0/13 131.0.72.0/22
  Require ip 2400:cb00::/32 2606:4700::/32 2803:f800::/32 2405:b500::/32
  Require ip 2405:8100::/32 2a06:98c0::/29 2c0f:f248::/32
</RequireAny>
```

Then:
1. Check the site still loads through Cloudflare, and that a request straight to the server IP is
   refused (`curl -k -H "Host: chargepluscs.com" https://SERVER_IP/en` → 403).
2. Set `BEHIND_CLOUDFLARE=true` in cPanel's environment variables and restart the app. The app
   then trusts Cloudflare's visitor IP and country headers (rate limits, lead records, the
   WhatsApp number for each country).

cPanel itself (port 2083), webmail and SSH don't go through this file and keep working.
Cloudflare's IP list rarely changes. Check it once a year.

## 7. Check it worked

```bash
curl -sI https://chargepluscs.com/en | grep -iE "cf-ray|server|strict-transport|content-security"
```
Expect `server: cloudflare`, a `cf-ray` header, HSTS and the CSP. Then test: sign in to `/admin`,
send a test form once forms exist, and open the site from a phone on mobile data.

---

## What the code does

| Piece | File |
|---|---|
| Security headers: HSTS, CSP (allows Turnstile and Cloudflare Web Analytics), frame, referrer and permissions policies | `src/lib/security-headers.ts`, applied in `next.config.ts` |
| Real visitor IP and country from `CF-Connecting-IP` / `CF-IPCountry`, only when `BEHIND_CLOUDFLARE=true` | `src/lib/request-info.ts` |
| Turnstile server check (fails closed in production) and widget for forms and the AI assistant | `src/lib/turnstile.ts`, `src/components/forms/turnstile.tsx` |
| Admin sign-in cookie marked Secure when the site URL is https | `src/collections/Users.ts` |
| Tests | `tests/int/cloudflare.int.spec.ts` |

When adding a third-party script (GTM, Meta Pixel, Clarity, YouTube), add its domains to the CSP
in `src/lib/security-headers.ts`, or the browser blocks it.
