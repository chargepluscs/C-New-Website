'use client'

import { Button, toast, useConfig, useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

/**
 * "Enter code" box on a recipient email (admin). Shown while the address is pending; calls the
 * collection's /verify and /resend endpoints.
 */
export function RecipientVerify() {
  const { id } = useDocumentInfo()
  const status = useFormFields(([fields]) => fields.status?.value)
  const email = useFormFields(([fields]) => fields.email?.value)
  const {
    config: {
      routes: { api },
    },
  } = useConfig()
  const router = useRouter()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  if (!id) {
    return (
      <p style={{ margin: '0 0 24px', color: 'var(--theme-elevation-600)' }}>
        After you save, a 6-digit code is emailed to this address. Enter it here to verify it.
      </p>
    )
  }
  if (status === 'verified') {
    return (
      <p style={{ margin: '0 0 24px', color: 'var(--theme-success-600, green)', fontWeight: 600 }}>
        ✓ Verified. Forms can send to this address.
      </p>
    )
  }

  const call = async (action: 'verify' | 'resend') => {
    setBusy(true)
    setMessage(null)
    try {
      const res = await fetch(`${api}/recipient-emails/${id}/${action}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(action === 'verify' ? { code } : {}),
      })
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (!res.ok || !json.ok) {
        setMessage({ ok: false, text: json.error || 'Something went wrong.' })
        return
      }
      if (action === 'verify') {
        toast.success('Address verified')
        router.refresh()
      } else {
        setMessage({ ok: true, text: `A new code was sent to ${String(email ?? '')}.` })
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      style={{
        margin: '0 0 24px',
        padding: 16,
        border: '1px solid var(--theme-warning-500, orange)',
        borderRadius: 6,
      }}
      data-recipient-verify
    >
      <p style={{ margin: '0 0 12px' }}>
        <strong>Not verified yet.</strong> We emailed a 6-digit code to {String(email ?? 'this address')}. Forms
        can&apos;t send here until it is entered (codes last 15 minutes, 5 tries).
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <label htmlFor="recipient-code" style={{ position: 'absolute', left: -9999 }}>
          Verification code
        </label>
        <input
          id="recipient-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="6-digit code"
          maxLength={12}
          style={{ padding: '8px 12px', fontSize: 18, letterSpacing: 4, width: 180 }}
        />
        <Button buttonStyle="primary" size="medium" disabled={busy || !code.trim()} onClick={() => call('verify')}>
          Verify
        </Button>
        <Button buttonStyle="secondary" size="medium" disabled={busy} onClick={() => call('resend')}>
          Resend code
        </Button>
      </div>
      {message ? (
        <p role="status" style={{ margin: '12px 0 0', color: message.ok ? 'inherit' : 'var(--theme-error-500, red)' }}>
          {message.text}
        </p>
      ) : null}
    </div>
  )
}
