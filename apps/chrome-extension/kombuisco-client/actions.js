// The clients' calls to the factory beyond reading a record (K07.2 to K07.6): finding the record linked to a page,
// linking one, the task commands (pick up, hand to a coding teammate, take back), the technical design, posting to the
// Commons, voting on a gate, and the reads behind notifications. Shared by the Chrome extension and the VS Code
// extension. It calls only the OpenAPI contract of the Factory API (`/v1`, src/kombuisco/api/openapi.yaml), and holds no
// secret: the caller passes a token (K03) or, in the browser, lets the person's KombuisCo session cookie go with the call.
//
// The factory decides. Every write here is an ordinary API call with its revision check, so the server's rules apply
// to it as to any other: a teammate never approves (D10), a vote needs the Approver role, a stale revision is a 409.
// Runs in the browser and in Node. No dependency.

import { ApiProblem } from './records.js';

/** The coding teammates a task may be handed to: active teammates of the Build studio. */
export const isCodingTeammate = (t) => t.stage === 'active' && (t.studio === 'build' || /coding/i.test(String(t.job_title ?? t.template ?? '')));

/** A key from another system, as the factory stores it in `external` (K07.2). */
export const externalKey = {
  jira: (key) => String(key).toUpperCase(),
  bitbucket: (workspace, repo, number) => `bitbucket:${workspace}/${repo}#${number}`,
  targetProcess: (id) => `tp:${id}`,
};

/**
 * Signs a person in with the factory's local accounts (K03, D4: while auth.yaml allows it) and returns the factory
 * token and its refresh token. The password goes to the factory only, and is never kept.
 */
export async function signIn(base, { email, password }, fetchImpl = (...a) => globalThis.fetch(...a)) {
  return authCall(base, '/v1/auth/session', { provider: 'local', email, password }, fetchImpl);
}

/** A new factory token for a refresh token (each refresh token works once, K03). */
export async function refreshToken(base, refresh, fetchImpl = (...a) => globalThis.fetch(...a)) {
  return authCall(base, '/v1/auth/refresh', { refresh_token: refresh }, fetchImpl);
}

async function authCall(base, path, body, fetchImpl) {
  const res = await fetchImpl(`${String(base).replace(/\/+$/, '')}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body) });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiProblem({ status: res.status, type: out.type, title: out.title, detail: out.detail ?? `KombuisCo answered ${res.status}.` });
  return out;
}

export class FactoryClient {
  /**
   * @param {object} o
   * @param {string} o.base          the factory's address (no trailing slash)
   * @param {string} [o.token]       a factory token, sent as Bearer (VS Code). Leave out in the browser.
   * @param {object} [o.headers]     extra headers on every call
   * @param {string} [o.credentials] fetch credentials: `include` in the browser, so the KombuisCo session goes with the call
   * @param {Function} [o.fetch]     the fetch to use (tests pass one)
   */
  constructor({ base, token, headers = {}, credentials, fetch: fetchImpl = (...args) => globalThis.fetch(...args) }) {
    if (!base) throw new Error('FactoryClient needs the factory address.');
    this.base = String(base).replace(/\/+$/, '');
    this.token = token;
    this.headers = headers;
    this.credentials = credentials;
    this.fetch = fetchImpl;
  }

  // ---------- reads ----------

  me() { return this.get('/v1/auth/me'); }

  /** One record with its ETag: `{ record, etag }`. `resource` is the contract's path segment (work-items, approvals …). */
  async record(resource, id) {
    const res = await this.call(`/v1/${resource}/${encodeURIComponent(id)}`);
    return { record: await res.json(), etag: res.headers.get('etag') };
  }

  /** The work item linked to a key from another system, or null (K07.2). */
  async findByExternal(key) {
    const page = await this.get(`/v1/work-items?external=${encodeURIComponent(key)}&limit=1`);
    return page.items?.[0] ?? null;
  }

  /** The gates waiting for the caller (or a person who delegated to them), oldest first. */
  async inbox({ limit = 50 } = {}) {
    return this.get(`/v1/approvals?mine=true&limit=${limit}`);
  }

  /** Every gate still waiting, oldest first, and the gates of one record. */
  async approvals({ record, status, limit = 100 } = {}) {
    const q = new URLSearchParams({ limit: String(limit) });
    if (record) q.set('record', record);
    if (status) q.set('status', status);
    return this.get(`/v1/approvals?${q}`);
  }

  /** The work items with an open pull request waiting for the caller's review (K07.6). */
  async reviews() { return this.all('/v1/work-items', { review: 'me' }); }

  /** The work items assigned to the caller, or to someone else. */
  async assigned(to = 'me') { return this.all('/v1/work-items', { assignee: to }); }

  /** The posts addressed to the caller across the channels they may see, newest first (K07.4). */
  async notifications({ since, limit = 50 } = {}) {
    const q = new URLSearchParams({ notify: 'me', limit: String(limit) });
    if (since) q.set('since', since);
    return this.get(`/v1/commons/posts?${q}`);
  }

  /** A record's Commons thread: the channel `<type>-<id>` and its posts, oldest first; null when it has none. */
  async thread(item) {
    const id = `${item.type}-${item.id}`;
    try {
      const posts = await this.all(`/v1/commons/channels/${encodeURIComponent(id)}/posts`);
      return { channel: id, posts };
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  }

  /** The runs of a record, newest first (teammate activity). */
  async runs({ record, limit = 10 } = {}) {
    const q = new URLSearchParams({ limit: String(limit) });
    if (record) q.set('record', record);
    return this.get(`/v1/runs?${q}`);
  }

  async teammates() { return this.all('/v1/teammates'); }
  async channels() { return this.all('/v1/commons/channels'); }
  async posts(channelId) { return this.all(`/v1/commons/channels/${encodeURIComponent(channelId)}/posts`); }
  async epics() { return this.all('/v1/work-items', { type: 'epic' }); }
  async products() { return this.all('/v1/products'); }

  async search(q, { limit = 20 } = {}) {
    return this.get(`/v1/search?q=${encodeURIComponent(q)}&limit=${limit}`);
  }

  /**
   * The technical design of a work item: the design artifacts of its epic, the one naming the item (or its story)
   * first. Null when the epic has none.
   */
  async technicalDesign(item) {
    const epic = item.type === 'epic' ? item.id : item.epic;
    if (!epic) return null;
    const page = await this.get(`/v1/artifacts?epic=${encodeURIComponent(epic)}&kind=design&limit=50`);
    const designs = page.items ?? [];
    const names = (a) => [...(a.stories ?? []), a.record].filter(Boolean);
    return designs.find((a) => names(a).includes(item.id)) ?? designs.find((a) => item.story && names(a).includes(item.story)) ?? designs[0] ?? null;
  }

  // ---------- writes: each one an ordinary call, with the revision it read ----------

  /** Reads a work item and applies `change(record)` (a merge patch) at the revision it read. */
  async patchWorkItem(id, change) {
    const { record, etag } = await this.record('work-items', id);
    const patch = change(record);
    return this.send('PATCH', `/v1/work-items/${encodeURIComponent(id)}`, patch, { 'if-match': etag });
  }

  /** Links a work item to a key from another system (R2.2): the key is added to its `external` list. */
  async linkExternal(id, key) {
    return this.patchWorkItem(id, (r) => {
      const keys = Array.isArray(r.external) ? r.external : r.external ? [r.external] : [];
      if (keys.some((k) => String(k).toLowerCase() === key.toLowerCase())) return {};
      return { external: [...keys, key] };
    });
  }

  /** Picks up a task: assigned to the caller, and in progress. */
  async pickUp(id) {
    const me = await this.me();
    return this.patchWorkItem(id, (r) => ({ assignee: me.id, status: r.status === 'done' ? r.status : 'in-progress' }));
  }

  /**
   * Hands a task to a coding teammate: the teammate is assigned and a handover records who handed it. The teammate
   * must be an active coding teammate; the factory's own rules still apply to whatever it does next.
   */
  async handToTeammate(id, teammateId) {
    const me = await this.me();
    const { record: teammate } = await this.record('teammates', teammateId);
    if (!isCodingTeammate(teammate)) throw new Error(`${teammate.name ?? teammateId} is not an active coding teammate.`);
    const saved = await this.patchWorkItem(id, (r) => ({ assignee: teammate.id, status: r.status === 'done' ? r.status : 'in-progress', handed_by: me.id }));
    const handover = await this.send('POST', '/v1/handovers', { record: id, from: me.id, to: teammate.id, title: `${id} handed to ${teammate.name ?? teammate.id}`, status: 'done' });
    return { record: saved, handover };
  }

  /** Takes a task back from the teammate it was handed to: the caller is assigned again, and the handover recorded. */
  async takeBack(id) {
    const me = await this.me();
    let from = null;
    const saved = await this.patchWorkItem(id, (r) => {
      from = r.assignee ?? null;
      return { assignee: me.id, handed_by: null };
    });
    const handover = from && from !== me.id
      ? await this.send('POST', '/v1/handovers', { record: id, from, to: me.id, title: `${id} taken back by ${me.name ?? me.id}`, status: 'done' })
      : null;
    return { record: saved, handover };
  }

  /**
   * Posts to the Commons. With `record` (a work item) and no channel, the post goes to the record's own channel, which
   * is made the first time.
   */
  async post({ channel, record, kind = 'working-on', body, mentions, replyTo }) {
    let id = channel;
    if (!id) {
      if (!record) throw new Error('A post needs a channel or a record.');
      id = `${record.type}-${record.id}`;
      try {
        await this.get(`/v1/commons/channels/${encodeURIComponent(id)}`);
      } catch (err) {
        if (err.status !== 404) throw err;
        await this.send('POST', '/v1/commons/channels', { kind: 'work-item', record: record.id });
      }
    }
    return this.send('POST', `/v1/commons/channels/${encodeURIComponent(id)}/posts`, {
      kind, body, ...(mentions?.length ? { mentions } : {}), ...(replyTo ? { reply_to: replyTo } : {}),
    });
  }

  /** Approves a gate, or sends it back with a reason, at the revision read just before (K05). */
  async vote(gateId, vote, reason) {
    const { etag } = await this.record('approvals', gateId);
    return this.send('POST', `/v1/approvals/${encodeURIComponent(gateId)}/votes`, { vote, ...(reason ? { reason } : {}) }, { 'if-match': etag });
  }

  /** Pauses or resumes a teammate (stage paused or active), at the revision read just before. Needs the hire permission. */
  async setTeammateStage(id, stage) {
    const { etag } = await this.record('teammates', id);
    return this.send('PATCH', `/v1/teammates/${encodeURIComponent(id)}`, { stage }, { 'if-match': etag });
  }

  // ---------- the wire ----------

  /** Every page of a list. */
  async all(route, params = {}) {
    const items = [];
    let cursor = null;
    do {
      const q = new URLSearchParams({ limit: '200', ...params });
      if (cursor) q.set('cursor', cursor);
      const page = await this.get(`${route}?${q}`);
      items.push(...(page.items ?? []));
      cursor = page.next_cursor ?? null;
    } while (cursor);
    return items;
  }

  async get(path) {
    return (await this.call(path)).json();
  }

  async send(method, path, body, headers = {}) {
    const res = await this.call(path, { method, body: JSON.stringify(body), headers: { 'content-type': 'application/json', ...headers } });
    return res.status === 204 ? null : res.json();
  }

  async call(path, { method = 'GET', body, headers = {} } = {}) {
    const res = await this.fetch(`${this.base}${path}`, {
      method,
      body,
      headers: { accept: 'application/json', ...(this.token ? { authorization: `Bearer ${this.token}` } : {}), ...this.headers, ...headers },
      ...(this.credentials ? { credentials: this.credentials } : {}),
      cache: 'no-store',
    });
    if (!res.ok) {
      const problem = await res.json().catch(() => ({}));
      throw new ApiProblem({ status: res.status, type: problem.type, title: problem.title, detail: problem.detail ?? `KombuisCo answered ${res.status}.` });
    }
    return res;
  }
}
