# Data entry with Claude (MCP)

The data-entry team can add and edit site content by chatting with Claude, for example: "Add the
Hikvision DS-2CD1043 camera to products, price 3,200 EGP, in English and Arabic". Claude reads and
writes the CMS through the MCP endpoint at `https://<site>/api/mcp`.

Code: `src/plugins/mcp.ts` (official `@payloadcms/plugin-mcp`, pinned to the Payload version).

## What Claude can and can't do

| Can | Can't |
|---|---|
| Find, create and update content: pages, services, industries, case studies, plans, plan features, products, categories, brands, software, videos, insights, guides, testimonials, clients, partners, team, FAQs, jobs, redirects | Delete anything (do it in the admin) |
| Edit the header, footer, health-check quiz and promotion popup | Upload images or files (upload in the admin under Media, then ask Claude to use them) |
| Fix image alt text | Change or delete leads, or show them to anyone but an admin |
| **Admins only:** read leads (name, contact details, message, status) | See or change users, chats, recipient emails or Site Settings |
| Write long text (descriptions, articles) from Markdown via the `setRichText` tool | Do anything the person's own role can't do in the admin |

Claude acts as the person who connected it. An **editor** can do through Claude exactly what that
editor can do in the admin panel. Pages, case studies and insights are saved as **drafts** unless the
person says to publish. Claude is told to write English and Arabic, check for duplicates first, and
never invent prices or client names (see `instructions` in `src/plugins/mcp.ts`).

## Connect Claude (once per person)

**Before you start:** an admin creates an account for the person in the CMS (`/admin` → Users) with
role **Editor**.

1. In Claude, open **Settings → Connectors → Add custom connector**.
2. Name: `Charge+ Website`. Address: `https://staging.chargepluscs.com/api/mcp`. Click **Add**.
3. Click **Connect**. A Charge+ page opens.
4. Type your website admin email and password, then click **Sign in and allow**.

Done. Ask Claude: "List the services on the Charge+ website."

On a Claude **Team or Enterprise** plan, an Owner does steps 1 and 2 once, in **Organization settings
→ Connectors**. Everyone else only does steps 3 and 4.

After the new site goes live on the main domain, use `https://chargepluscs.com/api/mcp` instead.

## Take access away

Admin panel → **Claude connections** → tick the person's connection → **Delete**. Their Claude stops
at once. Admins see everyone's connections; editors see only their own. Deleting the person's user
account ends all their connections and API keys too.

Changing a password does **not** end existing connections. If a password leaked, delete the
connections as well.

A connection that isn't used for 90 days ends by itself; the person clicks Connect again.

## API keys (for developers)

Claude Code and other tools can use a key instead of signing in: `/admin` → **Payload Mcp Api Keys**
→ **Create new**, tick **Enable API key**, copy the key, save. All permission boxes start ticked;
untick any to narrow the key. Treat it like a password, and delete it to revoke it.

```bash
claude mcp add --transport http chargeplus-cms https://chargepluscs.com/api/mcp --header "Authorization: Bearer paste-the-key-here"
```

## Example requests

- "Find the product 'TP-Link Archer C6' and set the price to 1,450 EGP."
- "Add an FAQ under Managed IT: 'Do you support Mac?' Answer: yes, macOS and Windows. Arabic too."
- "Create a draft insight about phishing for SMEs, ~400 words, English and Arabic."
- "Which products have no Arabic description?"
- "Prepare a promotion popup: 10% off cameras until 31 March. Don't show it yet."
- "Add a redirect from /en/old-cameras to /en/products?category=cameras."

## Operations notes

- The endpoint is `POST /api/mcp`. Without a valid sign-in or key it answers 401 with a
  `WWW-Authenticate` header that tells Claude where to sign in.
- Sign-in is OAuth 2.1 as the MCP spec asks: `src/lib/mcp-oauth/`, routes in
  `src/app/api/mcp-oauth/` and `src/app/.well-known/`, tests in `tests/int/mcp-oauth.int.spec.ts`.
  - Only Claude's callback (`claude.ai`, `claude.com`) and addresses on the person's own computer
    (Claude Code) can register. To allow another app, add its callback in `clients.ts`.
  - Client IDs are signed with `PAYLOAD_SECRET`, not stored. Changing that secret ends every
    connection and API key.
  - Access tokens last 1 hour and are renewed automatically. Codes and tokens are stored as hashes.
  - The address must match `NEXT_PUBLIC_SERVER_URL` exactly, without `www`.
- Cloudflare: `/api/*` is already excluded from cache (`docs/CLOUDFLARE.md` §4). If Claude reports
  403/challenge errors or "Couldn't reach the MCP server", add a WAF custom rule: path starts with
  `/api/mcp` or `/.well-known/oauth` → **Skip** Browser Integrity
  Check and Security Level. Bot Fight Mode on the free plan can't be skipped; turn it off if it
  blocks MCP.
- Schema: keys live in `payload_mcp_api_keys`, connections in `mcp_connections`, codes and tokens in
  `mcp_oauth_grants`. Migrations run by themselves on start.
- Every change goes through Payload's normal hooks, so the site's cache purge runs as it does for
  admin edits.
