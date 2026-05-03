/**
 * Blackbox FastAPI client. Server-side only — every call carries a
 * session token resolved from the Auth.js JWT, which lives in an
 * httpOnly cookie and never reaches browser JS.
 */
import "server-only";

const API_BASE = process.env.BLACKBOX_API_URL ?? "http://localhost:8080";

class BlackboxApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: unknown,
  ) {
    super(
      `Blackbox API ${status}: ${typeof body === "string" ? body : JSON.stringify(body)}`,
    );
    this.name = "BlackboxApiError";
  }
}

async function request<T = unknown>(
  method: "GET" | "POST" | "DELETE",
  path: string,
  opts: { body?: unknown; sessionToken?: string } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (opts.sessionToken) {
    headers["X-Session-Token"] = opts.sessionToken;
  }
  const r = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    cache: "no-store",
  });
  const text = await r.text();
  let parsed: unknown = text;
  if (text.length > 0) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }
  if (!r.ok) throw new BlackboxApiError(r.status, parsed);
  return parsed as T;
}

// =============================================================================
// Auth surface
// =============================================================================

export interface OAuthExchangeResponse {
  session_token: string;
  expires_ns: number;
  user_id: string;
  email: string;
  display_name: string | null;
}

export async function exchangeOAuthIdentity(payload: {
  provider: string;
  subject: string;
  email: string;
  display_name: string | null;
}): Promise<OAuthExchangeResponse> {
  return request<OAuthExchangeResponse>("POST", "/api/v1/auth/oauth-exchange", {
    body: payload,
  });
}

export async function logout(sessionToken: string): Promise<void> {
  await request("POST", "/api/v1/auth/logout", { sessionToken });
}

// =============================================================================
// Me
// =============================================================================

export interface Me {
  user_id: string;
  email: string;
  display_name: string | null;
  expires_ns: number;
}

export async function getMe(sessionToken: string): Promise<Me> {
  return request<Me>("GET", "/api/v1/me", { sessionToken });
}

// =============================================================================
// Endpoints
// =============================================================================

export interface Endpoint {
  endpoint_id: string;
  endpoint_name: string;
  platform: string | null;
  created_ns: number;
}

export async function listEndpoints(sessionToken: string): Promise<Endpoint[]> {
  const r = await request<{ endpoints: Endpoint[] }>(
    "GET",
    "/api/v1/me/endpoints",
    { sessionToken },
  );
  return r.endpoints;
}

export async function createEndpoint(
  sessionToken: string,
  payload: { endpoint_name: string; platform?: string | null },
): Promise<Endpoint> {
  return request<Endpoint>("POST", "/api/v1/me/endpoints", {
    sessionToken,
    body: payload,
  });
}

// =============================================================================
// Keys
// =============================================================================

export interface AgentKey {
  key_id: string;
  key_prefix: string;
  endpoint_id: string;
  endpoint_name: string;
  agent_id: string;
  allowed_event_types: string[];
  created_ns: number;
  last_seen_ns: number | null;
  revoked_ns: number | null;
}

export interface MintKeyResponse {
  key_id: string;
  plaintext_key: string;
  key_prefix: string;
  endpoint_id: string;
  agent_id: string;
  allowed_event_types: string[];
}

export async function listKeys(
  sessionToken: string,
  includeRevoked = false,
): Promise<AgentKey[]> {
  const path = includeRevoked
    ? "/api/v1/me/keys?include_revoked=true"
    : "/api/v1/me/keys";
  const r = await request<{ keys: AgentKey[] }>("GET", path, { sessionToken });
  return r.keys;
}

export async function mintKey(
  sessionToken: string,
  payload: {
    endpoint_id: string;
    agent_id: string;
    allowed_event_types: string[];
  },
): Promise<MintKeyResponse> {
  return request<MintKeyResponse>("POST", "/api/v1/me/keys", {
    sessionToken,
    body: payload,
  });
}

export async function revokeKey(
  sessionToken: string,
  keyId: string,
): Promise<void> {
  await request("POST", `/api/v1/me/keys/${encodeURIComponent(keyId)}/revoke`, {
    sessionToken,
  });
}

// =============================================================================
// Audit
// =============================================================================

export interface AuditEvent {
  seq: number;
  prev_hash: string;
  ts_ns: number;
  kind: string;
  payload: Record<string, unknown>;
  line_hash: string;
}

export async function listAudit(
  sessionToken: string,
  limit = 100,
): Promise<AuditEvent[]> {
  const r = await request<{ events: AuditEvent[] }>(
    "GET",
    `/api/v1/me/audit?limit=${limit}`,
    { sessionToken },
  );
  return r.events;
}

export async function verifyAudit(
  sessionToken: string,
): Promise<{ valid: boolean; head_seq: number; head_hash: string }> {
  return request("GET", "/api/v1/me/audit/verify", { sessionToken });
}

// =============================================================================
// Enrollment tokens
// =============================================================================

export interface EnrollmentToken {
  token_prefix: string;
  endpoint_name_hint: string | null;
  agent_id_hint: string | null;
  created_ns: number;
  expires_ns: number;
  used_ns: number | null;
  used_endpoint_id: string | null;
}

export interface MintEnrollmentTokenResponse {
  token: string;
  token_prefix: string;
  expires_ns: number;
}

export async function mintEnrollmentToken(
  sessionToken: string,
  payload: {
    endpoint_name_hint?: string | null;
    agent_id_hint?: string;
    allowed_event_types?: string[];
    ttl_seconds?: number;
  } = {},
): Promise<MintEnrollmentTokenResponse> {
  return request<MintEnrollmentTokenResponse>(
    "POST",
    "/api/v1/me/enrollment-tokens",
    {
      sessionToken,
      body: {
        agent_id_hint: payload.agent_id_hint ?? "logicd",
        allowed_event_types: payload.allowed_event_types ?? ["tool_event", "heartbeat"],
        ttl_seconds: payload.ttl_seconds ?? 86400,
        endpoint_name_hint: payload.endpoint_name_hint ?? null,
      },
    },
  );
}

export async function listEnrollmentTokens(
  sessionToken: string,
): Promise<EnrollmentToken[]> {
  const r = await request<{ tokens: EnrollmentToken[] }>(
    "GET",
    "/api/v1/me/enrollment-tokens",
    { sessionToken },
  );
  return r.tokens;
}

// =============================================================================
// Per-endpoint detail
// =============================================================================

export interface EndpointDetail {
  endpoint: Endpoint;
  keys: AgentKey[];
}

export async function getEndpoint(
  sessionToken: string,
  endpointId: string,
): Promise<EndpointDetail> {
  return request<EndpointDetail>(
    "GET",
    `/api/v1/me/endpoints/${encodeURIComponent(endpointId)}`,
    { sessionToken },
  );
}

export interface RecentEvent {
  event_id: string;
  event_type: string;
  subtype: string | null;
  source: string;
  ts_ns: number;
  tick_index: number;
  file_path: string;
  line_number: number;
  byte_offset: number;
  byte_end: number;
  sha256: string;
  payload_stripped: boolean;
  ingested_at: string | null;
}

export async function getEndpointEvents(
  sessionToken: string,
  endpointId: string,
  limit = 50,
): Promise<RecentEvent[]> {
  const r = await request<{ events: RecentEvent[] }>(
    "GET",
    `/api/v1/me/endpoints/${encodeURIComponent(endpointId)}/events?limit=${limit}`,
    { sessionToken },
  );
  return r.events;
}

export { BlackboxApiError };
