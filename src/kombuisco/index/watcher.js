// The file watcher (R4.3, D6): keeps the index current with changes made outside this process: a person editing a
// file by hand, or an integration service writing through the store library. chokidar is already a dependency. Each
// path's changes are handled one at a time, in order. Changes to the event log go to the event stream instead.
import chokidar from 'chokidar';
import path from 'node:path';
import { relative, kindOf, isIgnored } from '../store/paths.js';
import { layoutOf } from '../store/layout.js';

const EVENT_FILE = /^events\/(\d{4}-\d{2}-\d{2})\.md$/;

/** `root`: the factory folder, or its layout with areas (layout.js): each area's parts are watched too (K09). */
export function createWatcher({ root, store, index, log = console }) {
  const layout = layoutOf(root);
  const tops = new Set(layout.dirs().map((d) => path.resolve(d)));
  const queues = new Map();
  let closed = false;

  function enqueue(rel, work) {
    const previous = queues.get(rel) ?? Promise.resolve();
    const next = previous.then(work).catch((err) => log.warn?.(`kombuisco watcher: ${rel}: ${err.message}`));
    queues.set(rel, next);
    next.finally(() => {
      if (queues.get(rel) === next) queues.delete(rel);
    });
    return next;
  }

  async function changed(rel) {
    try {
      await store.adoptChange(rel, { known: () => index.known(rel) });
    } catch (err) {
      if (err.status === 422) index.problem(rel, err.message);
      else throw err;
    }
  }

  async function removed(rel) {
    const previous = index.at(rel);
    if (!previous) return index.remove(rel);
    await store.forget(rel, previous);
  }

  function on(kind, full) {
    if (closed) return;
    const rel = relative(layout, full);
    if (!rel || isIgnored(rel)) return;
    const day = EVENT_FILE.exec(rel);
    if (day) {
      if (kind !== 'unlink') enqueue(rel, () => store.events.catchUp(day[1]));
      return;
    }
    if (rel.startsWith('events/') || !kindOf(rel)) return;
    enqueue(rel, () => (kind === 'unlink' ? removed(rel) : changed(rel)));
  }

  const watcher = chokidar.watch(layout.dirs(), {
    ignoreInitial: true,
    // An editor that truncates and then writes must not be caught half-way: a change counts once the file's size has
    // held for 120 ms. Well inside the one second R4.3 allows.
    awaitWriteFinish: { stabilityThreshold: 120, pollInterval: 30 },
    ignored: (full) => {
      if (tops.has(path.resolve(full))) return false;
      const rel = relative(layout, full);
      // Outside the core's parts of an area (the Product app's own files), or an area's default place in the factory folder.
      if (rel === null) return true;
      return isIgnored(rel);
    },
  });
  watcher.on('add', (p) => on('add', p));
  watcher.on('change', (p) => on('change', p));
  watcher.on('unlink', (p) => on('unlink', p));
  watcher.on('error', (err) => log.warn?.(`kombuisco watcher: ${err.message}`));
  const ready = new Promise((resolve) => watcher.once('ready', resolve));

  return {
    ready,
    /** Resolves when every change seen so far has been handled (tests). */
    async settled() {
      while (queues.size) await Promise.allSettled([...queues.values()]);
    },
    async close() {
      closed = true;
      await watcher.close();
      await this.settled();
    },
  };
}
