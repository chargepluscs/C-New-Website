# Data entry with Claude (MCP)

The data-entry team can add and edit site content by chatting with Claude, for example: "Add the
Hikvision DS-2CD1043 camera to products, price 3,200 EGP, in English and Arabic". Claude reads and
writes the CMS through the MCP endpoint at `https://<site>/api/mcp`.

Code: `src/plugins/mcp.ts` (official `@payloadcms/plugin-mcp`, pinned to the Payload version).

## What Claude can and can't do

| Can | Can't |
|---|---|
| Find, create and update content: pages, services, industries, case studies, plans, plan features, products, categories, brands, software, videos, insights, guides, testimonials, clients, partners, team, FAQs, jobs, redirects | Delete anything (do it in the admin) |
| Edit the header, footer and health-check quiz | Upload images or files (upload in the admin under Media, then ask Claude to use them) |
| Fix image alt text | See or change users, leads, chats, recipient emails or Site Settings |
| Write long text (descriptions, articles) from Markdown via the `setRichText` tool | Do anything the person's own role can't do in the admin |

Each key acts as the person who made it. An **editor** key can do exactly what that editor can do in
the admin panel. Pages, case studies and insights are saved as **drafts** unless the person says to
publish. Claude is told to write English and Arabic, check for duplicates first, and never invent
prices or client names (see `instructions` in `src/plugins/mcp.ts`).

## Setup (once per person)

1. **Admin:** in the CMS (`/admin` → Users), create an account for the person with role **Editor**.
2. **The person:** sign in to `/admin` → **Admin → Payload Mcp Api Keys** → **Create new**.
   - Label: their name and device, e.g. "Mona – laptop".
   - Tick **Enable API key**, then copy the key shown. Treat it like a password.
   - All permission boxes start ticked. Untick any to narrow the key.
   - Save.
3. **Connect Claude** (pick one):

   **Claude Desktop app.** Settings → Developer → Edit Config, and add to
   `claude_desktop_config.json` (needs Node.js installed):
   ```json
   {
     "mcpServers": {
       "chargeplus-cms": {
         "command": "npx",
         "args": ["-y", "mcp-remote", "https://chargepluscs.com/api/mcp",
                  "--header", "Authorization:Bearer ${CHARGEPLUS_KEY}"],
         "env": { "CHARGEPLUS_KEY": "paste-the-key-here" }
       }
     }
   }
   ```
   Restart Claude Desktop. "chargeplus-cms" appears in the tools menu.

   **Claude Code:**
   ```bash
   claude mcp add --transport http chargeplus-cms https://chargepluscs.com/api/mcp --header "Authorization: Bearer paste-the-key-here"
   ```

   Use `https://staging.chargepluscs.com/api/mcp` to practise on staging first.

## Revoking access

When someone leaves or loses a laptop: admin opens **Payload Mcp Api Keys**, finds their keys and
deletes them (admins see everyone's keys; editors only their own). Their Claude stops working at once.

## Example requests

- "Find the product 'TP-Link Archer C6' and set the price to 1,450 EGP."
- "Add an FAQ under Managed IT: 'Do you support Mac?' Answer: yes, macOS and Windows. Arabic too."
- "Create a draft insight about phishing for SMEs, ~400 words, English and Arabic."
- "Which products have no Arabic description?"
- "Add a redirect from /en/old-cameras to /en/products?category=cameras."

## Operations notes

- The endpoint is `POST /api/mcp`. It answers 401 without a valid key.
- Cloudflare: `/api/*` is already excluded from cache (`docs/CLOUDFLARE.md` §4). If Claude reports
  403/challenge errors, add a WAF custom rule: path equals `/api/mcp` → **Skip** Browser Integrity
  Check and Security Level. Bot Fight Mode on the free plan can't be skipped; turn it off if it
  blocks MCP.
- Schema: the keys live in `payload_mcp_api_keys` (migration `20261221_161047_mcp_api_keys`, applied
  automatically on the next deploy).
- Every change goes through Payload's normal hooks, so the site's cache purge runs as it does for
  admin edits.
