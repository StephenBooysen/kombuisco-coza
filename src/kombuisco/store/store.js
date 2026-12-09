// The store library (R2, R3): the only code that writes to the factory folder, shared by the core and the
// integration services. A record is a markdown file with YAML front matter, or a YAML settings file (APP-1), and
// carries a `revision`. Every change:
//
//   1. takes the record's lock file (cross-process, K02-5),
//   2. reads the file and compares its revision with the one the caller read (If-Match), refusing a stale one,
//   3. writes a temporary file in the same folder, fsyncs and renames it, so a reader never sees half a file,
//   4. bumps the revision, appends one event to the day's log, and tells the index (read your own writes).
//
// Nothing else keeps state: no database, no version history (A3).
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { resolve, kindOf } from './paths.js';
import { parseMarkdown, serializeMarkdown, parseYaml, dumpYaml, setRevisionLine } from './frontmatter.js';
import { notFound, revisionRequired, staleRevision, alreadyExists, invalid } from './errors.js';
import { createLocks } from './lock.js';
import { createEventLog } from './events.js';
import { identify } from './identity.js';

const RENAME_RETRIES = [10, 30, 100, 300];

export const hashOf = (text) => crypto.createHash('sha1').update(String(text)).digest('hex');

/** Decodes a file's text into a record: `{ path, kind, data, body, revision, hash }`. */
export function decode(rel, text) {
  const kind = kindOf(rel);
  if (!kind) throw invalid(`${rel} is neither markdown nor YAML.`);
  const { data, body } = kind === 'yaml' ? { data: parseYaml(text, rel), body: null } : parseMarkdown(text, rel);
  const revision = Number(data.revision) || 0;
  return { path: rel, kind, data, body, revision, hash: hashOf(text), ...identify(rel, data) };
}

export function encode(kind, data, body) {
  return kind === 'yaml' ? dumpYaml(data) : serializeMarkdown(data, body ?? '');
}

async function renameWithRetry(from, to) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fs.rename(from, to);
    } catch (err) {
      const held = err.code === 'EPERM' || err.code === 'EBUSY' || err.code === 'EACCES';
      if (!held || attempt >= RENAME_RETRIES.length) throw err;
      await new Promise((r) => setTimeout(r, RENAME_RETRIES[attempt]));
    }
  }
}

/** Writes `text` to `full` through a temporary file in the same folder (R3.2). */
export async function atomicWrite(full, text) {
  await fs.mkdir(path.dirname(full), { recursive: true });
  const tmp = `${full}.tmp-${crypto.randomBytes(4).toString('hex')}`;
  const handle = await fs.open(tmp, 'w');
  try {
    await handle.writeFile(text, 'utf8');
    await handle.sync();
  } finally {
    await handle.close();
  }
  try {
    await renameWithRetry(tmp, full);
  } catch (err) {
    await fs.rm(tmp, { force: true });
    throw err;
  }
}

/** The fields an event names its record by, so the stream can be filtered by product, work item or channel (R5.2). */
export function eventFields(record) {
  const { data = {}, id, type } = record;
  return {
    record: id ?? undefined,
    record_type: type ?? undefined,
    product: data.product ?? (type === 'product' ? id : undefined),
    epic: data.epic ?? (type === 'epic' ? id : undefined),
    channel: data.channel ?? (type === 'channel' ? id : undefined),
    path: record.path,
    revision: record.revision,
  };
}

/**
 * A file in an area (layout.js) that names no record type: one the Product app wrote before K09, which the core leaves
 * alone (never indexed, never given a revision).
 */
export const isForeign = (root, rel, record) => Boolean(root && typeof root === 'object' && root.areaOf(rel) && !record?.type);

/**
 * @param {object} o
 * @param {string|object} o.root    the factory folder, or its layout with areas (layout.js)
 * @param {{ iso(): string }} o.clock business time
 * @param {(record: object|null, rel: string) => void} [o.onChange]  told after every write (the index)
 */
export function createStore({ root, clock, locks = createLocks(root), eventLog = createEventLog({ root, clock, locks }), onChange = () => {} }) {
  const listeners = new Set([onChange]);
  const changed = (record, rel) => {
    for (const fn of listeners) fn(record, rel);
  };

  async function readText(rel) {
    try {
      return await fs.readFile(resolve(root, rel), 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT' || err.code === 'EISDIR') return null;
      throw err;
    }
  }

  /** The record at `rel`, or null. */
  async function read(rel) {
    const text = await readText(rel);
    return text == null ? null : decode(rel, text);
  }

  async function put(rel, kind, data, body) {
    const text = encode(kind, data, body);
    await atomicWrite(resolve(root, rel), text);
    return decode(rel, text);
  }

  /** Creates a record at revision 1. Refuses when something is already there. */
  async function create(rel, data, body = '', { actor = 'system', actorKind, source = 'api', event = 'record.created', detail } = {}) {
    const kind = kindOf(rel);
    if (!kind) throw invalid(`${rel} must end in .md or .yaml.`);
    return locks.withLock(rel, async () => {
      if ((await readText(rel)) != null) throw alreadyExists(rel);
      const record = await put(rel, kind, { ...data, revision: 1 }, body);
      changed(record, rel);
      await eventLog.append({ type: event, actor, ...(actorKind ? { actor_kind: actorKind } : {}), source, ...eventFields(record), detail });
      return record;
    });
  }

  /**
   * Updates a record. `change(current)` returns `{ data, body }` (the whole new front matter and body), or is that
   * object itself. `ifMatch` is the revision the caller read: required (428), and refused when stale (409).
   */
  async function update(rel, change, { ifMatch, actor = 'system', actorKind, source = 'api', event = 'record.updated', detail } = {}) {
    if (ifMatch === undefined || ifMatch === null || ifMatch === '') throw revisionRequired();
    return locks.withLock(rel, async () => {
      const text = await readText(rel);
      if (text == null) throw notFound(rel);
      const current = decode(rel, text);
      if (String(current.revision) !== String(ifMatch)) throw staleRevision(current, ifMatch);
      const next = typeof change === 'function' ? await change(current) : change;
      const data = { ...(next.data ?? current.data), revision: current.revision + 1 };
      const record = await put(rel, current.kind, data, next.body === undefined ? current.body : next.body);
      changed(record, rel);
      await eventLog.append({ type: event, actor, ...(actorKind ? { actor_kind: actorKind } : {}), source, ...eventFields(record), detail });
      return record;
    });
  }

  /**
   * A change the watcher saw (D6). `known()` gives the index's entry for the file, read under the lock:
   *   - the same text as the index has: our own write, nothing to do (null);
   *   - a higher revision than the index has (or a new file that has one): written through the store library by
   *     another process, which logged its own event; the index is told, nothing is logged;
   *   - otherwise a hand edit: counted with no revision check, and the revision moved one above the one the index knew
   *     by changing only that line (K02-4); the event says `source: file`.
   * Returns `{ record, handEdit }`, or null when the file is gone or unchanged. Throws when the file does not parse.
   */
  async function adoptChange(rel, { known = () => null } = {}) {
    return locks.withLock(rel, async () => {
      const text = await readText(rel);
      if (text == null) return null;
      const k = known();
      if (k && k.hash === hashOf(text)) return null;
      // An area's file that is no record of the core's (layout.js): left alone. One that stopped being a record leaves
      // the index.
      if (root && typeof root === 'object' && root.areaOf(rel)) {
        let parsed = null;
        try {
          parsed = text.trim() ? decode(rel, text) : null;
        } catch (err) {
          if (k) throw err;
        }
        if (!parsed || isForeign(root, rel, parsed)) {
          if (k) changed(null, rel);
          return null;
        }
      }
      if (!text.trim()) throw invalid(`${rel} is empty.`);
      let record = decode(rel, text);
      const viaStore = k ? record.revision > k.revision : record.data.revision != null;
      if (viaStore) {
        changed(record, rel);
        return { record, handEdit: false };
      }
      const revision = Math.max(record.revision, k?.revision ?? 0) + 1;
      const bumped = setRevisionLine(text, revision, record.kind);
      // Still being written by the person: leave it; the watcher sees the next change and comes back.
      if ((await readText(rel)) !== text) return null;
      await atomicWrite(resolve(root, rel), bumped);
      record = decode(rel, bumped);
      changed(record, rel);
      await eventLog.append({ type: k ? 'record.changed' : 'record.created', actor: 'file', source: 'file', ...eventFields(record) });
      return { record, handEdit: true };
    });
  }

  /** A record removed outside the API: the index drops it and the log says so. */
  async function forget(rel, previous) {
    changed(null, rel);
    await eventLog.append({ type: 'record.removed', actor: 'file', source: 'file', ...eventFields(previous ?? { path: rel }) });
  }

  return {
    root,
    locks,
    events: eventLog,
    read,
    readText,
    create,
    update,
    adoptChange,
    forget,
    /** Runs `fn` holding several records' locks (R3.3). */
    transaction: (rels, fn) => locks.withLocks(rels, fn),
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}
