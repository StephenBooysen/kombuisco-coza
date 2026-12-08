// The records client (K07.8, K07.9): how a KombuisCo client opens a factory record as markdown and saves it back with its
// revision check. Shared by the Chrome side panel and the VS Code virtual file system. It calls only the OpenAPI
// contract of the Factory API (`/v1`, src/kombuisco/api/openapi.yaml); it holds no secret: the caller passes a token (K03).
//
// Runs in the browser and in Node (fetch is global in both). No dependency.

/** The API path segment for each record type (the contract's paths). Unknown types are refused, not guessed. */
export const RESOURCE = Object.freeze({
  product: 'products',
  idea: 'work-items', epic: 'work-items', feature: 'work-items', story: 'work-items', task: 'work-items', defect: 'work-items',
  artifact: 'artifacts',
  gate: 'approvals',
  handover: 'handovers',
  teammate: 'teammates',
  run: 'runs',
  channel: 'commons/channels',
});

/** The route of one record: `/v1/<resource>/<id>`. */
export function recordPath(type, id) {
  const resource = RESOURCE[type];
  if (!resource) throw new Error(`There is no API resource for a ${type} record.`);
  return `/v1/${resource}/${encodeURIComponent(id)}`;
}

/** A stale save: the record changed since it was read. `current` is the text the folder holds now (K07.8). */
export class StaleRevision extends Error {
  constructor(current, mine, etag) {
    super('The record changed since you read it.');
    this.name = 'StaleRevision';
    this.current = current;
    this.mine = mine;
    this.etag = etag;
  }
}

/** Any other refusal, as the RFC 9457 problem the API sent. */
export class ApiProblem extends Error {
  constructor(problem) {
    super(problem?.detail ?? problem?.title ?? 'The request was refused.');
    this.name = 'ApiProblem';
    this.status = problem?.status;
    this.code = String(problem?.type ?? '').split('/').pop();
  }
}

/** The headers every call sends: the caller's factory token (Bearer), and the accepted type. */
function headersFor({ token, headers = {} } = {}, extra = {}) {
  return { ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers, ...extra };
}

/**
 * Opens a record as markdown: `{ text, etag, revision }`. The text is the file as the folder holds it, front matter and
 * body, so what a person edits is what is saved.
 */
export async function openRecord(base, type, id, options = {}) {
  const res = await fetch(`${base}${recordPath(type, id)}`, { headers: headersFor(options, { accept: 'text/markdown' }) });
  if (!res.ok) throw new ApiProblem(await problemOf(res));
  const etag = res.headers.get('etag');
  return { text: await res.text(), etag, revision: revisionOf(etag) };
}

/**
 * Saves the markdown back with the revision it was read at (`etag`, sent as If-Match). A stale revision throws a
 * StaleRevision with the current text, so the caller can offer Compare, Take theirs or Reapply mine (brief §7).
 * Returns `{ etag, revision }` when it is saved.
 */
export async function saveRecord(base, type, id, text, { etag, ...options } = {}) {
  const res = await fetch(`${base}${recordPath(type, id)}`, {
    method: 'PATCH',
    headers: headersFor(options, { 'content-type': 'text/markdown', 'if-match': etag ?? '' }),
    body: text,
  });
  if (res.status === 409) {
    const problem = await problemOf(res);
    const latest = await openRecord(base, type, id, options);
    throw new StaleRevision(latest.text, text, latest.etag ?? problem?.current?.etag);
  }
  if (!res.ok) throw new ApiProblem(await problemOf(res));
  const newEtag = res.headers.get('etag');
  return { etag: newEtag, revision: revisionOf(newEtag) };
}

/**
 * The three ways out of a stale save (brief §7). `takeTheirs` drops the edit and returns the current text;
 * `reapplyMine` saves the edit again over the current revision; `compare` gives both texts for a diff view.
 */
export const resolveStale = {
  takeTheirs(stale) {
    return { text: stale.current, etag: stale.etag, action: 'take-theirs' };
  },
  async reapplyMine(base, type, id, stale, options = {}) {
    const saved = await saveRecord(base, type, id, stale.mine, { ...options, etag: stale.etag });
    return { ...saved, action: 'reapply-mine' };
  },
  compare(stale) {
    return { mine: stale.mine, theirs: stale.current, action: 'compare' };
  },
};

/** The revision in an ETag (`"14"`) as a number, or null. */
export function revisionOf(etag) {
  const m = /"?(\d+)"?/.exec(String(etag ?? ''));
  return m ? Number(m[1]) : null;
}

async function problemOf(res) {
  try {
    return await res.json();
  } catch {
    return { status: res.status, title: res.statusText, detail: `The API answered ${res.status}.` };
  }
}
