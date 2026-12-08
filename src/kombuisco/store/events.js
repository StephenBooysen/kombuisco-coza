// The append-only event log (R5.1): one markdown file per day, `events/2026-12-05.md`, each event a fenced YAML block
// with `id`, `at`, `type`, `actor`, `source`, `record` and `revision`. Every write through the store appends one.
// The same log feeds `GET /v1/events` (server-sent events): ids sort in time order (`2026-12-05.000042`), so a client
// that reconnects with Last-Event-ID gets every later event from the files, once.
//
// Other processes on the folder (the integration services) append to the same files under the same lock; the
// watcher calls catchUp() when a day file changes, which hands their events to this process's listeners.
import fs from 'node:fs/promises';
import path from 'node:path';
import { resolve } from './paths.js';
import { dumpYaml, parseYaml } from './frontmatter.js';

const BLOCK = /^```yaml\r?\n([\s\S]*?)^```[ \t]*$/gm;
const ID = /^(\d{4}-\d{2}-\d{2})\.(\d{6,})$/;

export const dayOf = (iso) => String(iso).slice(0, 10);
export const isEventId = (id) => ID.test(String(id ?? ''));

export function parseEvents(text) {
  const out = [];
  for (const m of String(text ?? '').matchAll(BLOCK)) {
    try {
      out.push(parseYaml(m[1]));
    } catch {
      // A damaged block (a hand edit) is skipped; the rest of the day still reads.
    }
  }
  return out;
}

export function createEventLog({ root, clock, locks }) {
  const listeners = new Set();
  const counts = new Map(); // day -> { size, count }: how many events the file held when this process last looked
  let lastEmitted = null;
  const fileOf = (day) => `events/${day}.md`;

  async function readText(day) {
    try {
      return await fs.readFile(resolve(root, fileOf(day)), 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT') return '';
      throw err;
    }
  }

  async function countOf(day) {
    const full = resolve(root, fileOf(day));
    let size = 0;
    try {
      size = (await fs.stat(full)).size;
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
    const known = counts.get(day);
    if (known && known.size === size) return known.count;
    const events = parseEvents(await readText(day));
    const last = events.at(-1)?.id;
    const count = isEventId(last) ? Number(ID.exec(last)[2]) : events.length;
    counts.set(day, { size, count });
    return count;
  }

  function emit(event) {
    if (lastEmitted && event.id <= lastEmitted) return;
    lastEmitted = event.id;
    for (const fn of listeners) {
      try {
        fn(event);
      } catch {
        // A listener's failure never stops the log.
      }
    }
  }

  /** Appends one event and hands it to the listeners. Returns the event with its id and time. */
  async function append(input) {
    const at = input.at ?? clock.iso();
    const day = dayOf(at);
    const rel = fileOf(day);
    const event = await locks.withLock(rel, async () => {
      const seq = (await countOf(day)) + 1;
      const { id: _id, at: _at, ...rest } = withoutUndefined(input);
      const e = { id: `${day}.${String(seq).padStart(6, '0')}`, at, ...rest };
      const full = resolve(root, rel);
      await fs.mkdir(path.dirname(full), { recursive: true });
      const header = seq === 1 && !(await readText(day)) ? `---\ntype: event-log\ndate: ${day}\n---\n` : '';
      await fs.appendFile(full, `${header}\n\`\`\`yaml\n${dumpYaml(e)}\`\`\`\n`, 'utf8');
      counts.set(day, { size: (await fs.stat(full)).size, count: seq });
      return e;
    });
    emit(event);
    return event;
  }

  /** Every event of one day, in order. */
  async function readDay(day) {
    return parseEvents(await readText(day));
  }

  /** The event log's days, oldest first. */
  async function days() {
    try {
      return (await fs.readdir(resolve(root, 'events'))).filter((f) => /^\d{4}-\d{2}-\d{2}\.md$/.test(f)).map((f) => f.slice(0, 10)).sort();
    } catch (err) {
      if (err.code === 'ENOENT') return [];
      throw err;
    }
  }

  /** Every event after `lastId`, from its day up to today. An id the log never had replays nothing. */
  async function since(lastId) {
    const m = ID.exec(String(lastId ?? ''));
    if (!m) return [];
    const out = [];
    for (const day of (await days()).filter((d) => d >= m[1])) {
      for (const e of await readDay(day)) if (String(e.id) > lastId) out.push(e);
    }
    return out;
  }

  /** Hands listeners the events other processes appended since this one last looked (called by the watcher). */
  async function catchUp(day = dayOf(clock.iso())) {
    for (const e of await readDay(day)) if (isEventId(e.id)) emit(e);
  }

  /** Starts after the newest event already in the log, so catchUp() never replays the past to listeners. */
  async function init() {
    const all = await days();
    for (const day of all.reverse()) {
      const last = (await readDay(day)).map((e) => String(e.id)).filter(isEventId).at(-1);
      if (last) {
        if (!lastEmitted || last > lastEmitted) lastEmitted = last;
        break;
      }
    }
  }

  return {
    init,
    append,
    readDay,
    days,
    since,
    catchUp,
    on(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    get lastId() {
      return lastEmitted;
    },
  };
}

function withoutUndefined(o) {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null));
}
