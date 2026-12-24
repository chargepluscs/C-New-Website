# Google, Meta and Pixel integration plan

Draft, 2026-12-23. Built so far: the cookie consent banner (Stage 1, 2026-12-24).

## Goal

Know which ads, posts and searches produce **real sales leads**, and send that signal back to Google and Meta so their ads find more of the same.

In scope: Google Tag Manager (GTM), GA4, Google Ads conversions, Search Console, Meta Pixel, Meta Conversions API (CAPI), cookie consent.
Out of scope: social feeds embedded on the site, Messenger chat, TikTok, running the ad campaigns.

## What the site has today

| Piece | State |
|---|---|
| Event helper `src/lib/analytics.ts` | Works. Fills `dataLayer`, but nothing reads it |
| GTM, GA4, Meta Pixel and Clarity ID fields in Site settings → Analytics | Exist, but no code uses them |
| Search Console verification | Ready through a build variable |
| Form, quiz and assistant events | Fire already |
| WhatsApp and phone click events | **Missing, and WhatsApp is the main call to action** |
| Cookie consent banner | Built: `src/lib/consent.ts`, `src/components/layout/cookie-banner.tsx`. Loaders must check `getConsent()` and follow `subscribeConsent()` |
| Ad source saved on the lead (UTM, `gclid`, `fbclid`) | **Missing** |
| Content Security Policy (CSP) | Blocks Google and Meta scripts until their hosts are added |

Fix before connecting anything: `lead_submit` also fires when a suspected bot is silently dropped (`done` with no `leadId`). Left alone, bots would count as conversions and train the ads on spam.

## Decisions recommended

1. **Google runs through GTM. The Meta Pixel is loaded by our own code.** The Pixel and the server must share one event ID, which is simpler and testable in code. Do not also add the Pixel inside GTM, or everything counts twice.
2. **GA4 loads only through GTM.** Ignore the separate GA4 ID field when a GTM ID is set, for the same reason.
3. **Nothing loads before consent.** This loses data from visitors who decline, but is the easiest position to defend. CAPI follows the same choice: no marketing consent, no server event.
4. **Use the Pixel and CAPI together for leads.** Ad blockers stop the Pixel; the server event still arrives. Everything else is Pixel only.
5. **Only sales leads count as conversions.** Contact messages about support or partnership are excluded.
6. **No server-side GTM.** It needs extra hosting and upkeep, and direct CAPI covers the need.

## Event map

| Visitor action | Site event | GA4 | Google Ads | Meta |
|---|---|---|---|---|
| Views a page | automatic | `page_view` | Remarketing | `PageView` |
| Views a service, plan or product | `view_content` (new) | `view_item` | – | `ViewContent` |
| Taps WhatsApp | `whatsapp_click` (new) | Key event | Secondary | `Contact` |
| Taps a phone number | `phone_click` (new) | Key event | Secondary | `Contact` |
| Finishes the health check | `quiz_complete` | Event | – | Custom event |
| Sends a sales form, after the email code | `lead_submit` | `generate_lead` | **Primary** | `Lead`, Pixel + CAPI |
| Becomes a lead through the assistant | `assistant_lead` | `generate_lead` | **Primary** | `Lead`, Pixel + CAPI |

A WhatsApp tap is not a conversation, so it stays secondary: bidding on taps buys cheap accidental ones. No name, email, phone or message text ever goes into `dataLayer` or a URL.

## Stages

### Stage 0. Accounts (Charge+)

Create these under a company-owned login with two admins, not an employee's or agency's personal account.

- [ ] GTM: one web container
- [ ] GA4: one property, with separate data streams for staging and production
- [ ] Google Ads account, linked to GA4
- [ ] Search Console: domain property, verified by a DNS record in Cloudflare
- [ ] Meta business portfolio containing the Facebook Page, Instagram account and ad account
- [ ] Meta dataset (Pixel), and the domain verified by a DNS record in Cloudflare
- [ ] CAPI access token. Charge+ enters it directly in cPanel; never in chat, the CMS or git

### Stage 1. Site foundation (needs no accounts)

- [x] Consent banner in English and Arabic: Accept, Reject, Choose (analytics / marketing). Equal-weight buttons, and a "Cookie settings" link in the footer.
- Read consent in the browser only. Pages are cached, so the server must not vary them by cookie.
- Add WhatsApp, phone and content-view events; stop counting dropped bots.
- Save first and last source, UTM values, `gclid`, `gbraid`, `wbraid`, `fbclid`, landing page and marketing consent on each lead. Keep ad identifiers in browser storage only after marketing consent.
- Show the source in the lead's admin page and staff email.
- Database migration for the new lead fields, tested on a copy.

*Done when:* a test lead from a URL with UTM values shows its source in the admin, and rejecting cookies leaves no marketing data behind.

### Stage 2. Google

- When consent is withdrawn, remove the cookies the tools have set and reload, so nothing keeps running.
- Load GTM after consent, with the four consent signals set to denied first, then updated.
- Configure GA4, the conversion linker and the Google Ads lead conversion in GTM.
- Add Google's hosts to the CSP, including `www.google.com.eg`. Avoid Custom JavaScript variables in GTM: they need `unsafe-eval`, which we should not allow.
- Check GTM Preview on staging. The current `Cross-Origin-Opener-Policy: same-origin` header may block it; if so, relax it on staging only.
- Check that moving between pages without a reload counts one page view, not zero or two.

*Done when:* one test lead appears once in GA4 DebugView and once as a Google Ads conversion.

### Stage 3. Meta Pixel and CAPI

- Load the Pixel after marketing consent, using the ID from Site settings. Add `connect.facebook.net` and `www.facebook.com` to the CSP.
- When a lead is saved, the server creates a random event ID, stores it on the lead and returns it to the browser. Both sides send `Lead` with that ID.
- Send CAPI from `completeSubmission()`, which every form and the assistant already share. Run it in the background with retries, like the CP Manager sync, so a Meta outage never slows or loses a lead.
- Start with event ID, page URL, browser, IP and Meta's click and browser IDs. Add hashed email and phone only after the legal check below.
- Environment: `META_CAPI_TOKEN`, and `META_TEST_EVENT_CODE` on staging only.

*Done when:* Events Manager shows the browser and server `Lead` as one deduplicated event, and rejecting consent sends neither.

### Stage 4. Launch

- Update the Privacy page in both languages: what is collected, who receives it, how to withdraw.
- Enter production IDs in the CMS and the token in cPanel. Submit the sitemap in Search Console.
- Compare leads in the CMS with GA4 and Meta weekly for the first month. The CMS is the true count; the platforms will show fewer.

### Stage 5. After there is lead volume

- Send "qualified" and "won" outcomes back to Google Ads and Meta, so bidding follows revenue rather than form fills. This depends on the CP Manager sync.
- Optional: connect ad accounts to Claude for reporting. Meta has an official Ads MCP server (open beta) and Google publishes a read-only one for Google Ads. Start read-only; no automated spending.

## Legal check before production

Law-firm summaries say Egypt's data protection law (151/2020) has been fully enforceable since about 1 November 2026. They describe licences or permits for handling personal data, for electronic marketing and for sending data abroad, with fines up to EGP 5 million and possible criminal liability.

Google and Meta tracking very likely sends personal data abroad. **A consent banner alone may not be enough.** The summaries do not mention cookies or pixels, and one mentions exemptions for small databases without giving a threshold.

Ask a local lawyer:

1. Does Charge+ need a licence or permit, or does an exemption apply?
2. May we send analytics and advertising data to Google and Meta with consent, and on what conditions?
3. Does hashed email and phone matching change the answer?
4. Is a data protection officer required?

Stages 1 to 3 can be built and tested on staging with our own test data meanwhile. Turning tracking on in production waits for the answers.

## Risks

| Risk | Handling |
|---|---|
| Double counting | One loader per platform, shared event IDs, tests |
| Slower pages | Load after consent; compare Lighthouse before and after |
| Unreviewed scripts added through GTM | Two publishers at most; the CSP blocks unknown hosts, but not inline code |
| Test traffic in real reports | Separate GA4 stream and Meta test code on staging |

## Sources

- [Google: CSP for Tag Manager](https://developers.google.com/tag-platform/security/guides/csp)
- [Google: consent mode](https://developers.google.com/tag-platform/security/guides/consent)
- [Meta: Pixel and CAPI deduplication](https://developers.facebook.com/documentation/ads-commerce/conversions-api/deduplicate-pixel-and-server-events)
- [Meta: Ads MCP server](https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-overview)
- [Google Ads MCP server](https://github.com/googleads/google-ads-mcp)
- [A&O Shearman: Egypt grace period ends](https://www.aoshearman.com/en/insights/ao-shearman-on-data/egypt-personal-data-protection-law-grace-period-ends-and-full-compliance-is-required)
- [CMS: Egypt executive regulations](https://cms.law/en/are/legal-updates/egypt-s-pdpl-executive-regulations-issued-one-year-compliance-countdown-begins)
- [Clyde & Co: Egypt data privacy update](https://www.clydeco.com/en/insights/2026/01/egypt-regulatory-update-on-data-privacy)
