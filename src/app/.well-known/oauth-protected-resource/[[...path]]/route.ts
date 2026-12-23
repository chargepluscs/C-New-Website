import { MCP_PATH, resourceMetadata } from '@/lib/mcp-oauth/config'

/** Tells Claude which server signs people in to /api/mcp (RFC 9728). Also answers without the path. */
export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path } = await params
  if (path && `/${path.join('/')}` !== MCP_PATH) return new Response('Not found', { status: 404 })
  return Response.json(resourceMetadata(), { headers: { 'Access-Control-Allow-Origin': '*' } })
}
