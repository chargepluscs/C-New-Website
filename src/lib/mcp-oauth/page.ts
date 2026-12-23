import { randomBytes } from 'crypto'

import { AUTHORIZE_PATH } from './config'

/** The sign-in page Claude opens. Plain HTML with no scripts, under its own strict CSP. */

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const css = `
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f4f6f5;color:#17211b;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{width:100%;max-width:420px;background:#fff;border:1px solid #dfe5e1;border-radius:14px;padding:32px}
.brand{font-weight:700;font-size:20px;margin:0 0 20px}
h1{font-size:22px;line-height:1.3;margin:0 0 8px}
p{margin:0 0 16px}ul{margin:0 0 20px;padding-inline-start:20px}li{margin:4px 0}
label{display:block;font-weight:600;font-size:14px;margin:0 0 6px}
input{width:100%;padding:11px 12px;margin:0 0 16px;border:1px solid #87938c;border-radius:8px;font:inherit}
button{width:100%;padding:12px;border-radius:8px;border:1px solid transparent;font:inherit;font-weight:600;cursor:pointer}
.go{background:#17663a;color:#fff}.go:hover{background:#0f4f2b}
.no{background:#fff;color:#17211b;border-color:#c4cdc7;margin-top:10px}.no:hover{background:#f4f6f5}
input:focus-visible,button:focus-visible{outline:3px solid #7cc49a;outline-offset:2px}
.error{background:#fdecea;border:1px solid #f0b8b2;color:#8a1c12;border-radius:8px;padding:10px 12px}
.note{font-size:13px;color:#55615a;margin:18px 0 0}`

function html(title: string, body: string, status: number, formTargets: string[] = []): Response {
  const nonce = randomBytes(16).toString('base64')
  return new Response(
    `<!doctype html><html lang="en" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><style nonce="${nonce}">${css}</style></head><body><main><p class="brand">Charge+ website</p>${body}</main></body></html>`,
    {
      status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        // The other security headers for this page are in src/lib/security-headers.ts.
        // Browsers apply form-action to the redirect after the form too, so the app's address is listed.
        'Content-Security-Policy': [
          "default-src 'none'",
          `style-src 'nonce-${nonce}'`,
          `form-action ${["'self'", ...formTargets].join(' ')}`,
          "frame-ancestors 'none'",
          "base-uri 'none'",
        ].join('; '),
      },
    },
  )
}

export function signInPage(args: {
  app: string
  redirectUri: string
  params: Record<string, string>
  email?: string
  error?: string
  status?: number
}): Response {
  const target = new URL(args.redirectUri)
  const hidden = Object.entries(args.params)
    .map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`)
    .join('')
  return html(
    'Connect to the Charge+ website',
    `<h1>Connect ${esc(args.app)} to the website</h1>
<p>Sign in with your website admin email and password. Once connected, it can:</p>
<ul><li>Read website content, including drafts</li><li>Add and edit content as you, within your role</li><li>Read leads, if you are an admin</li></ul>
${args.error ? `<p class="error" role="alert">${esc(args.error)}</p>` : ''}
<form method="post" action="${AUTHORIZE_PATH}">${hidden}
<label for="email">Email</label><input id="email" name="email" type="email" autocomplete="username" required value="${esc(args.email ?? '')}"${args.email ? '' : ' autofocus'}>
<label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required${args.email ? ' autofocus' : ''}>
<button class="go" name="decision" value="allow">Sign in and allow</button>
<button class="no" name="decision" value="deny" formnovalidate>Cancel</button></form>
<p class="note">Only continue if you started this from Claude yourself. You will be sent back to <strong>${esc(target.host)}</strong>.</p>`,
    args.status ?? 200,
    [target.origin],
  )
}

export const errorPage = (message: string, status = 400): Response =>
  html(
    'Could not connect',
    `<h1>Could not connect</h1><p class="error" role="alert">${esc(message)}</p><p>Close this page, go back to Claude and click Connect again.</p>`,
    status,
  )
