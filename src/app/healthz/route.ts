import configPromise from '@payload-config'
import { getPayload } from 'payload'
import sharp from 'sharp'

export const dynamic = 'force-dynamic'

// Deployment smoke test: confirms the Node runtime, database and image pipeline work on the host.
// Reports only status flags — never config values or secrets.
export const GET = async () => {
  const checks: Record<string, { ok: boolean; detail?: string }> = {}

  try {
    const payload = await getPayload({ config: configPromise })
    await payload.count({ collection: 'users' })
    checks.database = { ok: true }
  } catch (err) {
    checks.database = { ok: false, detail: (err as Error).name }
  }

  try {
    const png = await sharp({
      create: { width: 4, height: 4, channels: 3, background: '#22a24a' },
    })
      .webp()
      .toBuffer()
    checks.sharp = { ok: png.length > 0 }
  } catch (err) {
    checks.sharp = { ok: false, detail: (err as Error).message.slice(0, 160) }
  }

  const ok = Object.values(checks).every((c) => c.ok)
  const mem = process.memoryUsage()

  return Response.json(
    {
      ok,
      checks,
      node: process.version,
      uptimeSeconds: Math.round(process.uptime()),
      rssMb: Math.round(mem.rss / 1024 / 1024),
    },
    { status: ok ? 200 : 503, headers: { 'cache-control': 'no-store' } },
  )
}
