/**
 * One email layout for every message the site sends (codes, staff notifications, auto-replies),
 * in English or Arabic (right-to-left). Inline styles only: mail clients ignore <style> blocks.
 */

export type EmailLocale = 'en' | 'ar'

export type EmailContent = {
  locale: EmailLocale
  /** Hidden preview line shown by mail clients next to the subject. */
  preheader?: string
  title: string
  paragraphs?: string[]
  /** A large, spaced-out code (verification emails). */
  code?: string
  /** Label/value rows (form submissions). Values are shown as plain text. */
  rows?: [label: string, value: string | null | undefined][]
  /** Long free text (a visitor's message), shown with line breaks. */
  message?: { label: string; text: string }
  footer?: string
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const nl2br = (s: string) => esc(s).replace(/\r?\n/g, '<br>')

const defaultFooter: Record<EmailLocale, string> = {
  en: 'Charge+ Computer Services · chargepluscs.com',
  ar: 'تشارج بلس لخدمات الكمبيوتر · chargepluscs.com',
}

export function renderEmail(c: EmailContent): { html: string; text: string } {
  const rtl = c.locale === 'ar'
  const dir = rtl ? 'rtl' : 'ltr'
  const align = rtl ? 'right' : 'left'
  const font = rtl
    ? "Tahoma, 'Segoe UI', Arial, sans-serif"
    : "-apple-system, 'Segoe UI', Roboto, Arial, sans-serif"
  const rows = (c.rows ?? []).filter(([, v]) => v != null && String(v).trim() !== '')
  const footer = c.footer ?? defaultFooter[c.locale]

  const html = `<!doctype html>
<html lang="${c.locale}" dir="${dir}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(c.title)}</title></head>
<body style="margin:0;padding:0;background:#f1f5f2;">
${c.preheader ? `<div style="display:none;max-height:0;overflow:hidden;">${esc(c.preheader)}</div>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f2;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" dir="${dir}" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:${font};color:#1b3b21;text-align:${align};">
<tr><td style="background:#07140b;padding:20px 28px;font-size:22px;font-weight:700;color:#ffffff;" dir="ltr" align="${align}">Charge<span style="color:#00e070;">+</span></td></tr>
<tr><td style="padding:28px;">
<h1 style="margin:0 0 16px;font-size:20px;line-height:1.4;color:#07140b;">${esc(c.title)}</h1>
${(c.paragraphs ?? []).map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155;">${nl2br(p)}</p>`).join('\n')}
${c.code ? `<p dir="ltr" style="margin:20px 0;text-align:center;font-family:Menlo,Consolas,monospace;font-size:32px;letter-spacing:8px;font-weight:700;color:#07140b;background:#f1f5f2;border-radius:12px;padding:16px;">${esc(c.code)}</p>` : ''}
${
  rows.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 16px;border-collapse:collapse;font-size:14px;">
${rows
  .map(
    ([k, v]) =>
      `<tr><td style="padding:8px 0;border-bottom:1px solid #e2e8f0;color:#64748b;width:38%;vertical-align:top;">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #e2e8f0;color:#07140b;vertical-align:top;">${nl2br(String(v))}</td></tr>`,
  )
  .join('\n')}
</table>`
    : ''
}
${c.message ? `<p style="margin:16px 0 6px;font-size:13px;color:#64748b;">${esc(c.message.label)}</p><div style="font-size:15px;line-height:1.7;color:#07140b;background:#f8faf9;border-radius:12px;padding:14px 16px;">${nl2br(c.message.text)}</div>` : ''}
</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">${esc(footer)}</td></tr>
</table>
</td></tr></table>
</body></html>`

  const text = [
    c.title,
    '',
    ...(c.paragraphs ?? []).flatMap((p) => [p, '']),
    ...(c.code ? [c.code, ''] : []),
    ...rows.map(([k, v]) => `${k}: ${v}`),
    ...(c.message ? ['', `${c.message.label}:`, c.message.text] : []),
    '',
    '--',
    footer,
  ].join('\n')

  return { html, text }
}
