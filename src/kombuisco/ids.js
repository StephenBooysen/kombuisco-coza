// Record ids (K02-8): `EP-031`, `ST-311`, `RUN-1287`. The next number is one above the larger of a counter kept in the
// store's hidden folder (`.kombuisco/ids/<prefix>`, written under a lock) and the highest id the index holds. The counter
// stops two processes taking the same id before the watcher has told the other one; losing it loses nothing, because
// the index still knows the highest id in the files.
import fs from 'node:fs/promises';
import { resolve, STATE_DIR } from './store/paths.js';
import { atomicWrite } from './store/store.js';

export function createIds({ root, locks, index }) {
  async function next(prefix, { width = 3 } = {}) {
    if (!/^[A-Z]{1,6}$/.test(prefix)) throw new Error(`Not an id prefix: ${prefix}`);
    const rel = `${STATE_DIR}/ids/${prefix}`;
    return locks.withLock(rel, async () => {
      const full = resolve(root, rel, { internal: true });
      let counter = 0;
      try {
        counter = Number((await fs.readFile(full, 'utf8')).trim()) || 0;
      } catch (err) {
        if (err.code !== 'ENOENT') throw err;
      }
      const n = Math.max(counter, index.maxNumber(prefix)) + 1;
      await atomicWrite(full, `${n}\n`);
      return `${prefix}-${String(n).padStart(width, '0')}`;
    });
  }
  return { next };
}
