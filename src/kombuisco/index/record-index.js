// The in-memory index (R4): built by scanning the factory folder at start-up, kept current by the store (its own
// writes) and the watcher (everyone else's). It holds each record's front matter, never its body, plus the BM25
// postings. It is never the source of truth: build() makes it again from the files, and a GET reads the file.
import fs from 'node:fs/promises';
import path from 'node:path';
import { decode, isForeign } from '../store/store.js';
import { relative, resolve, kindOf, isIgnored } from '../store/paths.js';
import { layoutOf } from '../store/layout.js';
import { createSearch } from './search.js';

const SKIP_TOP = new Set(['events']); // the event log is read by the event stream, not indexed
const BATCH = 64;

const collator = new Intl.Collator('en', { numeric: true });
export const naturalCompare = (a, b) => collator.compare(String(a), String(b));

/** A sort key worked out once per record: `ST-311` sorts as ("ST", 311), so lists never compare strings by locale. */
const ID_FORM = /^([A-Za-z:]+)-(\d+)$/;
function orderOf(id) {
  const m = ID_FORM.exec(String(id ?? ''));
  return m ? { prefix: m[1], n: Number(m[2]), id: String(id) } : { prefix: String(id ?? ''), n: -1, id: String(id ?? '') };
}
const byOrder = (a, b) => (a.order.prefix < b.order.prefix ? -1 : a.order.prefix > b.order.prefix ? 1 : a.order.n - b.order.n || (a.order.id < b.order.id ? -1 : a.order.id > b.order.id ? 1 : 0));

/** Text a record is found by: its id and title count twice, then its other short fields and its body. */
function searchText(record) {
  const d = record.data ?? {};
  const fields = Object.values(d).filter((v) => typeof v === 'string' && v.length < 200);
  return [record.id, record.id, d.title, d.title, d.name, ...fields, record.body ?? ''].filter(Boolean).join(' ');
}

/** `root`: the factory folder, or its layout with areas (layout.js): every folder of the layout is walked. */
export function createIndex({ root }) {
  const layout = layoutOf(root);
  const byPath = new Map(); // rel -> entry
  const byId = new Map(); // id -> rel
  const problems = new Map(); // rel -> reason
  const gone = new Map(); // rel -> the revision a file had when the index dropped it (damaged or deleted)
  const search = createSearch();
  let builtAt = null;
  let building = null;

  function entryOf(record) {
    const d = record.data ?? {};
    return {
      id: record.id,
      type: record.type,
      path: record.path,
      kind: record.kind,
      revision: record.revision,
      hash: record.hash,
      data: d,
      title: d.title ?? d.name ?? null,
      status: d.status ?? null,
      product: d.product ?? (record.type === 'product' ? record.id : null),
      epic: d.epic ?? (record.type === 'epic' ? record.id : null),
      channel: d.channel ?? (record.type === 'channel' ? record.id : null),
      order: orderOf(record.id ?? record.path),
    };
  }

  function remove(rel) {
    const old = byPath.get(rel);
    problems.delete(rel);
    if (!old) return null;
    gone.set(rel, old.revision);
    byPath.delete(rel);
    search.remove(rel);
    if (old.id && byId.get(old.id) === rel) {
      byId.delete(old.id);
      // A file that was refused as a duplicate of this id takes its place.
      for (const [other, reason] of problems) {
        const e = byPath.get(other);
        if (e?.id === old.id && reason.startsWith('duplicate id')) {
          byId.set(old.id, other);
          problems.delete(other);
          break;
        }
      }
    }
    return old;
  }

  /** Adds or replaces the record at its path. Returns the entry, or null for an area's file that is no record (K09). */
  function upsert(record) {
    if (isForeign(layout, record.path, record)) {
      remove(record.path);
      gone.delete(record.path);
      return null;
    }
    remove(record.path);
    gone.delete(record.path);
    const entry = entryOf(record);
    byPath.set(record.path, entry);
    search.put(record.path, searchText(record));
    if (entry.id) {
      const holder = byId.get(entry.id);
      if (holder && holder !== record.path && byPath.has(holder)) {
        problems.set(record.path, `duplicate id ${entry.id}: ${holder} already has it`);
      } else byId.set(entry.id, record.path);
    } else if (record.kind === 'md' && /^products\//.test(record.path)) {
      problems.set(record.path, 'no id in the front matter');
    }
    return entry;
  }

  function problem(rel, reason) {
    remove(rel);
    problems.set(rel, reason);
  }

  async function walk(dir, out) {
    let names;
    try {
      names = await fs.readdir(dir, { withFileTypes: true });
    } catch (err) {
      if (err.code === 'ENOENT') return out;
      throw err;
    }
    for (const d of names) {
      const full = path.join(dir, d.name);
      const rel = relative(layout, full);
      if (!rel || isIgnored(rel)) continue;
      if (d.isDirectory()) {
        if (!(dir === layout.root && (SKIP_TOP.has(d.name) || layout.isAreaName(d.name)))) await walk(full, out);
      } else if (d.isFile() && kindOf(rel)) out.push(rel);
    }
    return out;
  }

  /** Scans the folder and makes the index again from the files (R4.1, R4.2). */
  async function build() {
    if (building) return building;
    building = (async () => {
      const files = [];
      for (const dir of layout.dirs()) await walk(dir, files);
      const records = [];
      const failed = [];
      for (let i = 0; i < files.length; i += BATCH) {
        await Promise.all(files.slice(i, i + BATCH).map(async (rel) => {
          try {
            records.push(decode(rel, await fs.readFile(resolve(layout, rel), 'utf8')));
          } catch (err) {
            // An area's file the core can't read is the Product app's, not a damaged record (layout.js).
            if (err.code !== 'ENOENT' && !layout.areaOf(rel)) failed.push([rel, err.message]);
          }
        }));
      }
      byPath.clear();
      byId.clear();
      problems.clear();
      search.clear();
      // Sorted, so which of two files with one id wins never depends on read order.
      records.sort((a, b) => naturalCompare(a.path, b.path));
      for (const record of records) upsert(record);
      for (const [rel, reason] of failed) problems.set(rel, reason);
      builtAt = new Date().toISOString();
      return stats();
    })();
    try {
      return await building;
    } finally {
      building = null;
    }
  }

  function matches(e, f) {
    if (f.types && !f.types.includes(e.type)) return false;
    if (f.product && e.product !== f.product) return false;
    if (f.epic && e.epic !== f.epic && e.id !== f.epic) return false;
    if (f.status && e.status !== f.status) return false;
    if (f.channel && e.channel !== f.channel) return false;
    if (f.where && !f.where(e)) return false;
    return true;
  }

  /** Index entries matching the filter, in `sort` order (natural id order by default). */
  function list(filter = {}) {
    const out = [];
    for (const e of byPath.values()) if (e.id && byId.get(e.id) === e.path && matches(e, filter)) out.push(e);
    return out.sort(filter.sort ?? byOrder);
  }

  /** BM25 search within the filter: entries with their score, best first. */
  function query(text, filter = {}, limit = 50) {
    return search.query(text, {
      limit,
      accept: (rel) => {
        const e = byPath.get(rel);
        return Boolean(e?.id && byId.get(e.id) === rel && matches(e, filter));
      },
    }).map(({ key, score }) => ({ ...byPath.get(key), score: Math.round(score * 1000) / 1000 }));
  }

  function stats() {
    const types = {};
    for (const e of byPath.values()) if (e.type) types[e.type] = (types[e.type] ?? 0) + 1;
    return {
      records: byPath.size,
      types,
      built_at: builtAt,
      problems: [...problems].map(([p, reason]) => ({ path: p, reason })).sort((a, b) => naturalCompare(a.path, b.path)),
    };
  }

  return {
    root,
    build,
    upsert,
    remove,
    problem,
    stats,
    list,
    query,
    get: (id) => {
      const rel = byId.get(String(id));
      return rel ? byPath.get(rel) : null;
    },
    at: (rel) => byPath.get(rel) ?? null,
    /** What the index last knew of a file: its entry, or the revision it had when it was dropped (K02-4). */
    known(rel) {
      const entry = byPath.get(rel);
      if (entry) return entry;
      return gone.has(rel) ? { revision: gone.get(rel), hash: null } : null;
    },
    /** The highest number among ids `<prefix>-<n>` (for the next id, K02-8). */
    maxNumber(prefix) {
      const re = new RegExp(`^${prefix.replace(/[^A-Za-z0-9]/g, '')}-(\\d+)$`);
      let max = 0;
      for (const id of byId.keys()) {
        const m = re.exec(id);
        if (m) max = Math.max(max, Number(m[1]));
      }
      return max;
    },
    /** Every file the index holds, as `{ path, id, type, revision, hash }`, for comparing two builds. */
    snapshot: () => [...byPath.values()].map(({ path: p, id, type, revision, hash }) => ({ path: p, id, type, revision, hash }))
      .sort((a, b) => naturalCompare(a.path, b.path)),
    get size() {
      return byPath.size;
    },
  };
}
