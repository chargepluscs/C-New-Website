'use client'

import { Button, toast, useConfig, useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

/** "Retry sync" on a lead (admin): POST /api/leads/:id/crm-retry, then reload the lead. */
export function CrmRetry() {
  const { id } = useDocumentInfo()
  const status = useFormFields(([fields]) => fields['crm.status']?.value)
  const {
    config: {
      routes: { api },
    },
  } = useConfig()
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  if (!id || status === 'synced') return null

  const retry = async () => {
    setBusy(true)
    try {
      const res = await fetch(`${api}/leads/${id}/crm-retry`, { method: 'POST', credentials: 'include' })
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; status?: string; error?: string }
      if (json.ok) toast.success('Synced to CP Manager')
      else if (json.status === 'off') toast.error('CP Manager is not connected (CPM_BASE_URL is empty).')
      else toast.error(json.error || 'Not synced. Try again later.')
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ marginBottom: 24 }}>
      <Button buttonStyle="secondary" size="small" onClick={retry} disabled={busy}>
        {busy ? 'Syncing…' : 'Retry sync'}
      </Button>
    </div>
  )
}
