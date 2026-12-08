import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook } from 'payload'

/**
 * On-demand ISR: any content change purges the cached pages of both locales. The site is small,
 * so a full purge is simpler and safer than tracking which pages show which document. Pages
 * also revalidate on a timer (see `revalidate` in the route files) as a backstop for servers
 * running more than one process.
 *
 * Scripts outside Next.js (seed, migrations) have no cache to purge: they pass
 * `context: { disableRevalidate: true }`, and anything else that throws here is ignored.
 */
async function purge(context: Record<string, unknown>, logger?: { info: (m: string) => void }) {
  if (context.disableRevalidate) return
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/', 'layout')
    logger?.info('Revalidated all pages')
  } catch {
    // Not running inside a Next.js request (e.g. a CLI script).
  }
}

export const revalidateAfterChange: CollectionAfterChangeHook = async ({ doc, req }) => {
  await purge(req.context, req.payload.logger)
  return doc
}

export const revalidateAfterDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
  await purge(req.context, req.payload.logger)
  return doc
}

export const revalidateGlobal: GlobalAfterChangeHook = async ({ doc, req }) => {
  await purge(req.context, req.payload.logger)
  return doc
}

export const revalidateHooks = {
  afterChange: [revalidateAfterChange],
  afterDelete: [revalidateAfterDelete],
}
