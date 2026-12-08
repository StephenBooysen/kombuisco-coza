// The KombuisCo connection, shared by the side panel, the extension pages, the options page and the service worker (K07).
// The extension calls only the Factory API (`/v1`, the OpenAPI contract in src/kombuisco/api/openapi.yaml) and the host's
// `/healthz`. It holds no secret and no Jira or Bitbucket credentials: the person's KombuisCo session (the portal's cookie)
// is what identifies them, so the panel shows only what that session may see.

import { FactoryClient } from './kombuisco-client/actions.js';

export const DEFAULT_KOMBUISCO_URL = 'https://localhost:11001';

/** The record events the factory's stream sends (GET /v1/events): any of them may change what the panel shows. */
export const RECORD_EVENTS = ['record.created', 'record.updated', 'record.changed', 'record.removed'];

/** A client for the Factory API that sends the person's KombuisCo session cookie, never a token (R6.2). */
export async function factory() {
  return new FactoryClient({ base: await kombuiscoUrl(), credentials: 'include' });
}

/** Opens one of the full-tab extension pages (K07.3): roadmap, approvals, commons or teammates. */
export function openPage(page = 'approvals', extra = '') {
  return chrome.tabs.create({ url: chrome.runtime.getURL(`pages/app.html#${page}${extra}`) });
}

/** Whether the person wants notifications (the options page). On unless they turned it off. */
export async function notificationsOn() {
  const { notify } = await chrome.storage.sync.get({ notify: true });
  return notify !== false;
}

/** The KombuisCo address the person set on the options page (no trailing slash). */
export async function kombuiscoUrl() {
  const { kombuiscoUrl: url } = await chrome.storage.sync.get({ kombuiscoUrl: DEFAULT_KOMBUISCO_URL });
  return String(url).replace(/\/+$/, '');
}

export async function setKombuisCoUrl(url) {
  await chrome.storage.sync.set({ kombuiscoUrl: String(url).replace(/\/+$/, '') });
}

/** A call to KombuisCo with the person's session. Errors are returned, not thrown, so the panel can say what happened. */
async function call(path, { method = 'GET', timeout = 4000 } = {}) {
  const base = await kombuiscoUrl();
  try {
    return await fetch(`${base}${path}`, {
      method, credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(timeout),
    });
  } catch (err) {
    return { ok: false, status: 0, failure: err?.name === 'TimeoutError' ? 'KombuisCo did not answer in time' : 'KombuisCo is not reachable' };
  }
}

/**
 * Is KombuisCo there? `GET /healthz` needs no sign-in.
 * @returns {Promise<{ ok: boolean, url: string, version?: string, reason?: string }>}
 */
export async function checkKombuisCo() {
  const url = await kombuiscoUrl();
  const res = await call('/healthz');
  if (!res.ok) return { ok: false, url, reason: res.failure ?? `KombuisCo answered ${res.status}` };
  const body = await res.json().catch(() => ({}));
  return { ok: body.status === 'ok', url, version: body.version };
}

/**
 * Who is signed in to KombuisCo in this browser: `GET /v1/auth/me` with the session cookie.
 * @returns {Promise<{ signedIn: boolean, person?: { id: string, name: string, roles: string[] }, reason?: string }>}
 */
export async function whoAmI() {
  const res = await call('/v1/auth/me');
  if (res.status === 401) return { signedIn: false };
  if (!res.ok) return { signedIn: false, reason: res.failure ?? `KombuisCo answered ${res.status}` };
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
  if (!res.ok) return { total: 0, items: [], reason: res.failure ?? `KombuisCo answered ${res.status}` };
  const body = await res.json();
  return {
    total: body.total ?? (body.items ?? []).length,
    items: (body.items ?? []).map((row) => ({
      id: row.id, gate: row.gate, title: row.title ?? row.record ?? row.id, state: row.state,
      waitHours: row.wait_hours ?? 0, blockedBy: row.blocked_by ?? [], overTarget: Boolean(row.over_target),
    })),
  };
}
