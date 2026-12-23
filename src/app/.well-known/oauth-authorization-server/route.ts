import { serverMetadata } from '@/lib/mcp-oauth/config'

/** Where Claude finds the sign-in, registration and token addresses (RFC 8414). */
export const dynamic = 'force-dynamic'

export const GET = () => Response.json(serverMetadata(), { headers: { 'Access-Control-Allow-Origin': '*' } })
