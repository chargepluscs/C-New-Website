import nodemailer, { type Transporter } from 'nodemailer'

/**
 * Outgoing mail over SMTP (the cPanel mailbox in production, Mailpit locally: `npm run mailpit`).
 *
 * Environment (server only, never NEXT_PUBLIC_):
 * - SMTP_HOST, SMTP_PORT (587), SMTP_SECURE ("true" for port 465), SMTP_USER, SMTP_PASS
 * - MAIL_FROM, e.g. `Charge+ <no-reply@chargepluscs.com>`
 *
 * Without SMTP_HOST, development prints messages to the server log and production refuses to
 * send (the caller flags the lead, so nothing is lost).
 */

export type MailMessage = {
  to: string | string[]
  subject: string
  html: string
  text: string
  replyTo?: string
}

export class MailNotConfiguredError extends Error {
  constructor() {
    super('SMTP is not configured (SMTP_HOST is empty)')
  }
}

let transport: Transporter | null = null
let override: Transporter | null = null

function getTransport(): Transporter {
  if (override) return override
  if (transport) return transport
  const host = process.env.SMTP_HOST
  if (!host) {
    if (process.env.NODE_ENV === 'production') throw new MailNotConfiguredError()
    transport = nodemailer.createTransport({ jsonTransport: true })
    return transport
  }
  const port = Number(process.env.SMTP_PORT || 587)
  transport = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' }
      : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  })
  return transport
}

/** Tests only: swap the transport (null restores the real one). */
export function setMailTransportForTests(t: Transporter | null) {
  override = t
}

export const mailFrom = () => process.env.MAIL_FROM || 'Charge+ <no-reply@chargepluscs.com>'

export async function sendMail(msg: MailMessage): Promise<{ messageId: string }> {
  const t = getTransport()
  const info = await t.sendMail({
    from: mailFrom(),
    to: msg.to,
    subject: msg.subject,
    html: msg.html,
    text: msg.text,
    replyTo: msg.replyTo,
  })
  if (!process.env.SMTP_HOST && !override) {
    console.info(`[mail] (no SMTP_HOST) to=${String(msg.to)} subject=${msg.subject}\n${msg.text}`)
  }
  return { messageId: String(info.messageId ?? '') }
}
