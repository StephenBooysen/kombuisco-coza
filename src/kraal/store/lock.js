// Lock files for changes to the factory folder (R3.3, K02-5). The core and the integration services are separate
// processes on one folder, so an in-process mutex is not enough: each record path gets `<file>.lock`, created with
// `wx` (fails if it exists). Several paths are locked in sorted order, so two multi-file changes never wait on each
// other. Inside one process, calls for the same path also queue on a promise chain, so they don't poll each other.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { resolve } from './paths.js';
import { busy } from './errors.js';

const HOST = os.hostname();

export function createLocks(root, { timeoutMs = 10_000, staleMs = 30_000, pollMs = 15 } = {}) {
  const chains = new Map();

  /** True when the lock file is left over: too old, or held by a process on this host that no longer runs. */
  async function isStale(file) {
    let text;
    let stat;
    try {
      [text, stat] = await Promise.all([fs.readFile(file, 'utf8'), fs.stat(file)]);
    } catch (err) {
      return err.code === 'ENOENT' ? 'gone' : false;
    }
    if (Date.now() - stat.mtimeMs > staleMs) return true;
    const [pid, host] = text.split(' ');
    if (host === HOST && Number(pid) && Number(pid) !== process.pid) {
      try {
        process.kill(Number(pid), 0);
      } catch (err) {
        if (err.code === 'ESRCH') return true;
      }
    }
    return false;
  }

  async function acquire(rel, deadline) {
    const file = `${resolve(root, rel, { internal: true })}.lock`;
    await fs.mkdir(path.dirname(file), { recursive: true });
    for (;;) {
      try {
        const handle = await fs.open(file, 'wx');
        try {
          await handle.writeFile(`${process.pid} ${HOST} ${new Date().toISOString()}\n`);
        } finally {
          await handle.close();
        }
        return file;
      } catch (err) {
        if (err.code !== 'EEXIST') throw err;
      }
      const stale = await isStale(file);
      if (stale === true) await fs.rm(file, { force: true });
      else if (stale !== 'gone') {
        if (Date.now() > deadline) throw busy(rel);
        await new Promise((r) => setTimeout(r, pollMs));
      }
    }
  }

  /** Runs `fn` while holding the lock files of every path in `rels`. */
  async function withLocks(rels, fn) {
    const keys = [...new Set(rels)].sort();
    // Same-process queue first: one waiter per path at a time touches the lock file.
    const waits = [];
    const releases = [];
    for (const key of keys) {
      const previous = chains.get(key) ?? Promise.resolve();
      let release;
      const current = new Promise((r) => (release = r));
      const chained = previous.then(() => current);
      chains.set(key, chained);
      waits.push(previous);
      releases.push(() => {
        release();
        if (chains.get(key) === chained) chains.delete(key);
      });
    }
    const files = [];
    try {
      await Promise.all(waits);
      const deadline = Date.now() + timeoutMs;
      for (const key of keys) files.push(await acquire(key, deadline));
      return await fn();
    } finally {
      await Promise.all(files.map((f) => fs.rm(f, { force: true })));
      for (const r of releases) r();
    }
  }

  return { withLocks, withLock: (rel, fn) => withLocks([rel], fn) };
}
