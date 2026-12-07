import createMiddleware from 'next-intl/middleware'

import { routing } from './i18n/routing'

export default createMiddleware(routing)

export const config = {
  // Skip Payload (admin + api), Next internals, the health check and any file with an extension.
  matcher: ['/((?!api|admin|healthz|_next|_vercel|.*\\..*).*)'],
}
