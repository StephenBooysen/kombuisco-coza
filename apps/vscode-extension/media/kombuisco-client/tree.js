// The tree views' data for the VS Code extension (K07.6): what the explorer's KombuisCo views list. It reads the factory
// through the Factory API contract only (`/v1`, src/kombuisco/api/openapi.yaml) and holds no secret. The caller passes a
// token (K03) and the factory's address.
//
// No VS Code import here: the extension maps these plain objects to tree items, so this module runs and is tested in
// Node against a live KombuisCo. Reads only: nothing here writes to the factory.

import { ApiProblem } from './records.js';

/** The work types, in the order the tree shows them. */
export const WORK_TYPES = Object.freeze(['epic', 'feature', 'story', 'task', 'defect', 'idea']);

export class FactoryTree {
  /**
   * @param {object} o
   * @param {string} o.base     the factory's address (no trailing slash)
   * @param {string} [o.token]  a factory token, sent as Bearer
   * @param {object} [o.headers] extra headers on every call
   * @param {Function} [o.fetch] the fetch to use (defaults to the global one; tests pass one that records calls)
   */
  constructor({ base, token, headers = {}, fetch: fetchImpl = (...args) => globalThis.fetch(...args) }) {
    if (!base) throw new Error('FactoryTree needs the factory address.');
    this.base = base.replace(/\/+$/, '');
    this.token = token;
    this.headers = headers;
    this.fetch = fetchImpl;
  }

  /** The signed-in person, from `GET /v1/auth/me`: `{ id, name, roles }`. */
  async me() {
    const body = await this.#get('/v1/auth/me');
    return { id: body.id, name: body.name, roles: body.roles ?? [] };
  }

  /** The products, every page. */
  async products() {
    return (await this.#all('/v1/products')).map(summary);
  }

  /** Every work item of one type, every page. A type that is not a work type is refused, not guessed. */
  async workItems(type) {
    if (!WORK_TYPES.includes(type)) throw new Error(`${type} is not a work type.`);
    const items = await this.#all('/v1/work-items', { type });
    return items.map(summary);
  }

  /**
   * The work items that name this person as their owner or assignee, every type. The list route has no "mine" filter,
   * so the filter is applied here, once the lists are read.
   */
  async myWork(personId) {
    const all = await this.#all('/v1/work-items');
    return all
      .filter((item) => item.owner === personId || item.assignee === personId)
      .map((item) => ({ ...summary(item), owner: item.owner ?? null, assignee: item.assignee ?? null }));
  }

  /** The approvals waiting for this person (or for someone who delegated to them), oldest first. */
  async waitingForMe() {
    const rows = await this.#all('/v1/approvals', { mine: 'true' });
    return rows.map((row) => ({
      id: row.id,
      gate: row.gate,
      record: row.record,
      title: row.title ?? row.record ?? row.id,
      state: row.state,
      waitHours: row.wait_hours ?? 0,
      blockedBy: row.blocked_by ?? [],
      overTarget: Boolean(row.over_target),
    }));
  }

  /** The work items with an open pull request waiting for this person's review (`review=me`), with the pull request. */
  async reviews() {
    const rows = await this.#all('/v1/work-items', { review: 'me' });
    return rows.map((item) => ({ ...summary(item), pullRequest: item.pull_request ?? null }));
  }

  /** The tasks assigned to this person (`assignee=me`). */
  async myTasks() {
    return (await this.#all('/v1/work-items', { type: 'task', assignee: 'me' })).map((t) => ({ ...summary(t), assignee: t.assignee }));
  }

  /** The latest runs, newest first (one page): teammate activity. */
  async runs({ limit = 20 } = {}) {
    const url = new URL('/v1/runs', this.base);
    url.searchParams.set('limit', String(limit));
    const page = await this.#get(url);
    return (page.items ?? []).map((r) => ({ id: r.id, title: `${r.kind}${r.record ? ` · ${r.record}` : ''}`, type: 'run', status: r.status ?? null, record: r.record ?? null, teammate: r.teammate ?? null }));
  }

  /** The teammates, every page. */
  async teammates() {
    return (await this.#all('/v1/teammates')).map((t) => ({ ...summary(t), status: t.status ?? null }));
  }

  /** The Commons channels this person may see, every page. */
  async channels() {
    return (await this.#all('/v1/commons/channels')).map(summary);
  }

  /** The posts of a channel, oldest first, every page. Read only. */
  async posts(channelId) {
    const rows = await this.#all(`/v1/commons/channels/${encodeURIComponent(channelId)}/posts`);
    return rows.map((p) => ({ id: p.id, kind: p.kind ?? null, author: p.author?.name ?? p.author ?? null, at: p.at ?? p.created_at ?? null, body: p.body ?? '' }));
  }

  /** One page of a list, with its cursor. Every list here follows the cursor through `#all`. */
  async #all(route, params = {}) {
    const items = [];
    let cursor = null;
    do {
      const url = new URL(route, this.base);
      url.searchParams.set('limit', '200');
      for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
      if (cursor) url.searchParams.set('cursor', cursor);
      const page = await this.#get(url);
      items.push(...(page.items ?? []));
      cursor = page.next_cursor ?? null;
    } while (cursor);
    return items;
  }

  async #get(pathOrUrl) {
    const url = typeof pathOrUrl === 'string' ? `${this.base}${pathOrUrl}` : pathOrUrl;
    const res = await this.fetch(url, { headers: this.#headers() });
    if (!res.ok) {
      const problem = await res.json().catch(() => ({}));
      throw new ApiProblem({ status: res.status, type: problem.type, title: problem.title, detail: problem.detail ?? `KombuisCo answered ${res.status}.` });
    }
    return res.json();
  }

  #headers() {
    return { ...(this.token ? { authorization: `Bearer ${this.token}` } : {}), ...this.headers, accept: 'application/json' };
  }
}

/** The part of a record the tree shows: its id, title, type and status. */
function summary(item) {
  return { id: item.id, title: item.title ?? item.name ?? item.id, type: item.type ?? null, status: item.status ?? null };
}
