/**
 * Mailpit (local mail catcher, `npm run mailpit`) API for tests: find the messages sent to an
 * address and read them. https://mailpit.axllent.org/docs/api-v1/
 */
const API = process.env.MAILPIT_API || 'http://127.0.0.1:8025/api/v1'

export type MailSummary = { ID: string; Subject: string; To: { Address: string }[]; Created: string }
export type Mail = MailSummary & {
  Text: string
  HTML: string
  ReplyTo: { Address: string }[]
  From: { Address: string; Name: string }
}

export async function mailsTo(address: string): Promise<MailSummary[]> {
  const res = await fetch(`${API}/search?query=${encodeURIComponent(`to:"${address}"`)}&limit=50`)
  if (!res.ok) throw new Error(`Mailpit search failed (${res.status}). Is it running? npm run mailpit`)
  return ((await res.json()) as { messages: MailSummary[] }).messages
}

export async function readMail(id: string): Promise<Mail> {
  const res = await fetch(`${API}/message/${id}`)
  if (!res.ok) throw new Error(`Mailpit read failed (${res.status})`)
  return (await res.json()) as Mail
}

/** Waits for the newest message to `address` (optionally matching the subject). */
export async function waitForMail(
  address: string,
  opts: { subject?: RegExp; timeoutMs?: number; after?: Date } = {},
): Promise<Mail> {
  const until = Date.now() + (opts.timeoutMs ?? 15_000)
  while (Date.now() < until) {
    const list = (await mailsTo(address)).filter(
      (m) =>
        (!opts.subject || opts.subject.test(m.Subject)) &&
        (!opts.after || new Date(m.Created) >= opts.after),
    )
    if (list[0]) return readMail(list[0].ID)
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error(`No email to ${address}${opts.subject ? ` matching ${opts.subject}` : ''}`)
}

export async function deleteMailsTo(address: string): Promise<void> {
  const ids = (await mailsTo(address)).map((m) => m.ID)
  if (ids.length) {
    await fetch(`${API}/messages`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ IDs: ids }),
    })
  }
}

/** The 6-digit code in a verification email. */
export const codeIn = (mail: Mail) => /\b(\d{6})\b/.exec(mail.Text)?.[1] ?? null
