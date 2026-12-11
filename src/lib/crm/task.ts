import type { TaskConfig } from 'payload'

import { syncPending } from './sync'

/**
 * Payload job: every 10 minutes, retry leads CP Manager hasn't accepted yet (with backoff per
 * lead, see sync.ts). Scheduled on the `crm` queue, which `jobs.autoRun` runs.
 */
export const crmSyncTask: TaskConfig<{ input: Record<string, never>; output: { tried: number; synced: number } }> = {
  slug: 'crmSync',
  label: 'CP Manager: retry lead sync',
  schedule: [{ cron: '*/10 * * * *', queue: 'crm' }],
  retries: 0,
  handler: async ({ req }) => {
    const output = await syncPending(req.payload)
    return { output }
  },
}
