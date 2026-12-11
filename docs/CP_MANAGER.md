# CP Manager lead sync

Every website lead (contact, service request, free IT assessment, IT health check) is saved in
Payload first, emailed to staff, and then sent to **CP Manager**, Charge+'s own CRM. CP Manager
replaces the Odoo sync planned earlier.

> **Status: provisional.** CP Manager's API isn't confirmed yet. The adapter targets the shape
> below and is tested against a mock server (`tests/int/crm.int.spec.ts`). Sync is **off** until
> `CPM_BASE_URL` is set, so nothing breaks in the meantime.

## How it works

| Piece | Where |
| --- | --- |
| Adapter (request body, HTTP call, error types) | `src/lib/crm/cp-manager.ts` |
| Sync logic (first push, backoff, give up) | `src/lib/crm/sync.ts` |
| Retry job, every 10 minutes | `src/lib/crm/task.ts`, `jobs` in `src/payload.config.ts` |
| Lead fields ("CP Manager sync" in the sidebar) and the **Retry sync** button | `src/collections/Leads.ts`, `src/components/admin/crm-retry.tsx` |

1. When a form completes, the lead is pushed in the background. A CRM outage never fails or slows the form.
2. If CP Manager is down (network error, timeout, 408, 429, 5xx), the lead stays **Waiting / retrying**. The job tries again after 10 min, then 20, 40 and so on (capped at 12 h), up to **8 tries**, then marks it **FAILED**.
3. If CP Manager rejects the lead (other 4xx, a wrong API key), it is marked **FAILED** at once.
4. Staff can press **Retry sync** on any lead that isn't synced, including failed ones.
5. Leads marked spam are never sent.
6. Retries never create duplicates: each lead is sent with `Idempotency-Key: chargepluscs-lead-<id>` and the same `externalId`.

## Settings (server environment)

| Variable | Meaning |
| --- | --- |
| `CPM_BASE_URL` | e.g. `https://manager.chargepluscs.com`. Empty = sync off. |
| `CPM_API_KEY` | Sent as `Authorization: Bearer …`. |
| `CPM_LEADS_PATH` | Default `/api/leads`. |
| `CPM_TIMEOUT_MS` | Default `10000`. |

The retry job runs inside the Node server (cPanel/Passenger). If Passenger idles the app out, the
job pauses with it and catches up on the next request: leads are never lost, only delayed.

## What we assume (and send)

`POST {CPM_BASE_URL}{CPM_LEADS_PATH}`, JSON, answer `2xx` with `{ "id": … }` or `{ "data": { "id": … } }`:

```json
{
  "externalId": "chargepluscs-lead-123",
  "source": "website",
  "contact": { "name": "…", "jobTitle": "…", "email": "…", "phone": "+2010…" },
  "company": { "name": "…", "size": "11-25" },
  "campaign": { "source": "quiz", "service": "managed-it", "pageUrl": "…", "locale": "ar" },
  "description": "Message, assessment answers, quiz score… as plain text",
  "tags": ["website", "source:quiz", "email-verified", "governorate:giza"],
  "customFields": { "quizScore": 54, "quiz_backup": 17, "quiz_security": 50 },
  "createdAt": "2026-12-11T10:00:00.000Z"
}
```

Once the real API is known, only `toCpmLead()` and `pushLead()` in `src/lib/crm/cp-manager.ts`
should need to change (plus the mock in the test).

## Open questions for Osama / the CP Manager team

1. **Endpoint:** what's the base URL and the path to create a lead (or contact + opportunity)? Is there a staging instance we can test against?
2. **Auth:** API key (Bearer?), OAuth client credentials, or a user/password session? Who issues the key, and can it be limited to "create leads" only?
3. **Fields:** what's the lead object? Which fields are required, and what values do the select fields take (source, stage, owner, company size)? Is there a field for governorate or city?
4. **Contacts vs leads:** should we create a contact (and company) and link the lead to it, or just a lead?
5. **Duplicates:** does CP Manager match an existing contact by email or phone? If a known client fills a form, should it add a new lead, attach to the existing contact, or update it?
6. **Idempotency:** does it accept an `Idempotency-Key` header or an external ID, so a retry can't create a second lead?
7. **Quiz and assessment data:** are there custom fields for the health check score per area and the assessment answers, or should they go in the description or a note?
8. **Assignment:** who should new website leads be assigned to (round robin, by service, one sales inbox)?
9. **Response and errors:** what does it return on success (the new ID?) and on validation errors? Any rate limits?
10. **Webhook back:** should CP Manager tell the website when a lead is won, lost or contacted (to update the lead status here), or is the website copy only a backup?
11. **Spam and test leads:** should leads marked spam in Payload ever reach CP Manager (currently: no)?
