import { notFound, permanentRedirect, redirect } from 'next/navigation'

import { findRedirect } from './cms'

/**
 * 404 — unless the CMS has a redirect for this path (old-site URLs, renamed slugs), in which case
 * send a permanent redirect there.
 */
export async function notFoundOrRedirect(path: string): Promise<never> {
  let target: string | null = null
  try {
    target = await findRedirect(path)
  } catch {
    // Redirect lookup failing must not turn a 404 into a 500.
  }
  if (target) {
    if (target.startsWith('/') || /^https?:\/\//.test(target)) permanentRedirect(target)
    redirect(target)
  }
  notFound()
}
