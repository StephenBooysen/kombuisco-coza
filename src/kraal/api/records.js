// A record as the API returns it (K02-6, APP-2 "Records as returned"): its front matter fields, plus `body` (the
// markdown) and `path` (read only). A PATCH is a JSON merge patch (RFC 7396) of the same shape.
import { invalid } from '../store/errors.js';
import { parseMarkdown } from '../store/frontmatter.js';

/** The fields no PATCH may change: they name the record or say where it is (moving a record is not in K02). */
export const READ_ONLY = ['id', 'type', 'revision', 'path', 'product', 'epic', 'created_at', 'created_by'];
/** Names the representation uses itself, so no front matter field may have them. */
export const RESERVED = ['body', 'path'];

/** The full record: front matter, then body (markdown records only) and path. */
export function represent(record) {
  const out = { ...record.data, id: record.id ?? record.data.id, type: record.type ?? record.data.type, revision: record.revision };
  if (record.kind !== 'yaml') out.body = record.body ?? '';
  out.path = record.path;
  return out;
}

/** A list entry from the index: the front matter without the body. */
export function summarize(entry) {
  return { ...entry.data, id: entry.id, type: entry.type, revision: entry.revision, path: entry.path, ...(entry.score !== undefined ? { score: entry.score } : {}) };
}

/** RFC 7396: `null` removes a field, an object merges into an object, anything else replaces. */
export function mergePatch(target, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return structuredClone(patch);
  const out = target && typeof target === 'object' && !Array.isArray(target) ? structuredClone(target) : {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete out[key];
    else out[key] = mergePatch(out[key], value);
  }
  return out;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * The new `{ data, body }` from the current record and a merge patch. Refuses a change to a read-only field (sending
 * the same value is fine) and any field in `locked` (with its reason).
 */
export function applyPatch(current, patch, { locked = {}, stamp = {} } = {}) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw invalid('Send a JSON object: the fields to change, with null for a field to remove.');
  const now = represent(current);
  for (const key of READ_ONLY) {
    if (key in patch && !same(patch[key], now[key])) throw invalid(`${key} cannot be changed.`, { field: key });
  }
  for (const [key, reason] of Object.entries(locked)) {
    if (key in patch && !same(patch[key], now[key])) throw invalid(reason, { field: key });
  }
  if (current.kind === 'yaml' && 'body' in patch) throw invalid('Settings files have no body.', { field: 'body' });
  if ('body' in patch && patch.body !== null && typeof patch.body !== 'string') throw invalid('body must be markdown text.', { field: 'body' });
  const fields = Object.fromEntries(Object.entries(patch).filter(([k]) => !READ_ONLY.includes(k) && !RESERVED.includes(k)));
  const data = { ...mergePatch(current.data, fields), ...stamp };
  return { data, body: 'body' in patch ? (patch.body ?? '') : current.body };
}

/**
 * A markdown file (the whole record, front matter and body) as a merge patch against `current`: every field the file
 * drops becomes null, every field it has is sent, and the body is sent. The revision line is never sent (K07.8).
 */
export function markdownPatch(text, current) {
  let parsed;
  try {
    parsed = parseMarkdown(text, current.path);
  } catch (err) {
    throw invalid(`The markdown could not be read: ${err.message}`, { field: 'body' });
  }
  const incoming = parsed.data ?? {};
  const patch = {};
  for (const key of Object.keys(current.data)) {
    if (key !== 'revision' && !READ_ONLY.includes(key) && !RESERVED.includes(key) && !(key in incoming)) patch[key] = null;
  }
  for (const [key, value] of Object.entries(incoming)) if (key !== 'revision') patch[key] = value;
  patch.body = parsed.body ?? '';
  return patch;
}

/** Front matter fields from a create request: everything but the names the API sets or reserves. */
export function fieldsOf(input, drop = []) {
  const skip = new Set([...READ_ONLY, ...RESERVED, ...drop]);
  return Object.fromEntries(Object.entries(input ?? {}).filter(([k, v]) => !skip.has(k) && v !== undefined && v !== null));
}
