/**
 * OAuth 2.1 sign-in for the MCP endpoint, so staff can add the website to Claude as a custom
 * connector and sign in with their CMS email and password (docs/MCP_DATA_ENTRY.md).
 * Follows the MCP authorization spec: https://modelcontextprotocol.io/specification/latest/basic/authorization
 */

/** This site: both the authorization server and the owner of the MCP endpoint. */
export const issuer = () =>
  (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/+$/, '')

export const MCP_PATH = '/api/mcp'
export const mcpUrl = () => `${issuer()}${MCP_PATH}`
export const AUTHORIZE_PATH = '/api/mcp-oauth/authorize'

export const resourceMetadataUrl = () =>
  `${issuer()}/.well-known/oauth-protected-resource${MCP_PATH}`

/** The only scope: edit website content, within the person's own role. */
export const SCOPE = 'content'

export const CODE_SECONDS = 5 * 60
export const ACCESS_SECONDS = 60 * 60
/** A connection nobody uses for this long has to sign in again. */
export const REFRESH_SECONDS = 90 * 24 * 60 * 60
/** A refresh token may be repeated this soon after use: the reply can get lost on the way. */
export const REFRESH_GRACE_SECONDS = 60

export function resourceMetadata() {
  return {
    resource: mcpUrl(),
    authorization_servers: [issuer()],
    scopes_supported: [SCOPE],
    bearer_methods_supported: ['header'],
    resource_name: 'Charge+ Website CMS',
  }
}

export function serverMetadata() {
  const base = issuer()
  return {
    issuer: base,
    authorization_endpoint: `${base}${AUTHORIZE_PATH}`,
    token_endpoint: `${base}/api/mcp-oauth/token`,
    registration_endpoint: `${base}/api/mcp-oauth/register`,
    scopes_supported: [SCOPE],
    response_types_supported: ['code'],
    response_modes_supported: ['query'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    authorization_response_iss_parameter_supported: true,
  }
}

/** Sent with every 401 from /api/mcp: tells Claude where to sign in. */
export const wwwAuthenticate = (hadToken: boolean) =>
  `Bearer ${hadToken ? 'error="invalid_token", ' : ''}resource_metadata="${resourceMetadataUrl()}", scope="${SCOPE}"`

/** RFC 8707: a client may name the resource it wants a token for. Ours is the only valid one. */
export const isOurResource = (resource: string | null) =>
  resource === null || resource.replace(/\/$/, '') === mcpUrl()
