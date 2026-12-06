// The Kraal connection, shared by the side panel, the options page and the service worker (K07.1, K07.5).
// The extension calls only the Factory API (`/v1`, the OpenAPI contract in src/kraal/api/openapi.yaml) and the host's
// `/healthz`. It holds no secret and no Jira or Bitbucket credentials: the person's Kraal session (the portal's cookie)
// is what identifies them, so the panel shows only what that session may see.

export const DEFAULT_KRAAL_URL = 'https://localhost:11001';

/** The Kraal address the person set on the options page (no trailing slash). */
export async function kraalUrl() {
  const { kraalUrl: url } = await chrome.storage.sync.get({ kraalUrl: DEFAULT_KRAAL_URL });
  return String(url).replace(/\/+$/, '');
}

export async function setKraalUrl(url) {
  await chrome.storage.sync.set({ kraalUrl: String(url).replace(/\/+$/, '') });
}

/** A call to Kraal with the person's session. Errors are returned, not thrown, so the panel can say what happened. */
async function call(path, { method = 'GET', timeout = 4000 } = {}) {
  const base = await kraalUrl();
  try {
    return await fetch(`${base}${path}`, {
      method, credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(timeout),
    });
  } catch (err) {
    return { ok: false, status: 0, failure: err?.name === 'TimeoutError' ? 'Kraal did not answer in time' : 'Kraal is not reachable' };
  }
}

/**
 * Is Kraal there? `GET /healthz` needs no sign-in.
 * @returns {Promise<{ ok: boolean, url: string, version?: string, reason?: string }>}
 */
export async function checkKraal() {
  const url = await kraalUrl();
  const res = await call('/healthz');
  if (!res.ok) return { ok: false, url, reason: res.failure ?? `Kraal answered ${res.status}` };
  const body = await res.json().catch(() => ({}));
  return { ok: body.status === 'ok', url, version: body.version };
}

/**
 * Who is signed in to Kraal in this browser: `GET /v1/auth/me` with the session cookie.
 * @returns {Promise<{ signedIn: boolean, person?: { id: string, name: string, roles: string[] }, reason?: string }>}
 */
export async function whoAmI() {
  const res = await call('/v1/auth/me');
  if (res.status === 401) return { signedIn: false };
  if (!res.ok) return { signedIn: false, reason: res.failure ?? `Kraal answered ${res.status}` };
  const body = await res.json();
  return body.id ? { signedIn: true, person: { id: body.id, name: body.name, roles: body.roles ?? [] } } : { signedIn: false };
}

const GATE_LABEL = { 'product-package': 'Product package', 'design-package': 'Design package', 'build-package': 'Build package', 'go-live': 'Go-live' };
export const gateLabel = (gate) => GATE_LABEL[gate] ?? gate;

/**
 * The gates waiting for this person (or for someone who delegated to them), oldest first: `GET /v1/approvals?mine=true`.
 * @returns {Promise<{ total: number, items: Array<{ id, gate, title, state, waitHours, blockedBy, overTarget }>, reason?: string }>}
 */
export async function waitingForMe({ limit = 5 } = {}) {
  const res = await call(`/v1/approvals?mine=true&limit=${limit}`);
  if (res.status === 401) return { total: 0, items: [], signedIn: false };
  if (!res.ok) return { total: 0, items: [], reason: res.failure ?? `Kraal answered ${res.status}` };
  const body = await res.json();
  return {
    total: body.total ?? (body.items ?? []).length,
    items: (body.items ?? []).map((row) => ({
      id: row.id, gate: row.gate, title: row.title ?? row.record ?? row.id, state: row.state,
      waitHours: row.wait_hours ?? 0, blockedBy: row.blocked_by ?? [], overTarget: Boolean(row.over_target),
    })),
  };
}
