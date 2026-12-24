import config from '@payload-config'
import { REST_DELETE, REST_GET, REST_OPTIONS, REST_POST } from '@payloadcms/next/routes'

/**
 * /api/mcp — the same Payload endpoint as in (payload)/api/[...slug], but a POST waits for the tool
 * to finish before answering.
 *
 * The MCP plugin returns a streaming response first and runs the tool afterwards. Next.js applies
 * `revalidatePath` when the route handler returns, so a purge asked for by a save made through
 * Claude (src/hooks/revalidate.ts) came too late and was dropped: pages kept the old content until
 * the 5-minute timer. Tools are short and send no progress, so nothing is lost by not streaming.
 */
const args = { params: Promise.resolve({ slug: ['mcp'] }) }

const post = REST_POST(config)
const get = REST_GET(config)
const del = REST_DELETE(config)
const options = REST_OPTIONS(config)

export async function POST(request: Request) {
  const response = await post(request, args)
  if (!response.body) return response
  const body = await response.arrayBuffer()
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  })
}

export const GET = (request: Request) => get(request, args)
export const DELETE = (request: Request) => del(request, args)
export const OPTIONS = (request: Request) => options(request, args)
