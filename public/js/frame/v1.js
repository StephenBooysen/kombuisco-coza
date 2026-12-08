// The Factory API (/v1) from a page of the web portal (K08): the session cookie signs the call (K03), a write carries
// the CSRF token, and an RFC 9457 problem becomes an Error with its words. Shared by the frame and the layouts' pages.
import { csrfToken } from '/ui/js/api.js';

export class ProblemError extends Error {
  constructor(status, problem) {
    super(problem?.detail || problem?.title || `${status}`);
    this.name = 'ProblemError';
    this.status = status;
    this.problem = problem ?? null;
  }
}

/** `request('GET', 'search', { query: { q } })` → the JSON body, or throws a ProblemError. */
export async function v1(method, path, { query, body, signal, headers = {} } = {}) {
  let url = `/v1/${String(path).replace(/^\/+/, '')}`;
  if (query) {
    const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString();
    if (qs) url += `?${qs}`;
  }
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    signal,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(method !== 'GET' ? { 'X-CSRF-Token': csrfToken() } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const type = res.headers.get('content-type') ?? '';
  const data = /json/.test(type) ? await res.json().catch(() => null) : null;
  if (!res.ok) throw new ProblemError(res.status, data);
  return { data, etag: res.headers.get('etag') };
}

export const v1get = async (path, options) => (await v1('GET', path, options)).data;
