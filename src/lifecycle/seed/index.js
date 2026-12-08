// The lifecycle engine's default files: the rules people change at runtime (who approves what, and the readiness
// checks), kept as plain files in src/lifecycle/seed/data/, laid out exactly like data/system/workflows/. Items,
// approvals and handoffs come from people using KombuisCo: there is no sample story here (CHG-019). The tests bring the
// Acme Retail story themselves (test/fixtures/sample-story/workflows.js) and hand it in as `story`.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MARKER = ['seed.yaml'];
const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');

/** The default files, as path segments relative to the folder. */
async function defaultFiles() {
  const entries = await fs.readdir(DATA_DIR, { recursive: true, withFileTypes: true });
  return entries
    .filter((e) => e.isFile())
    .map((e) => path.relative(DATA_DIR, path.join(e.parentPath, e.name)).split(path.sep))
    .sort((a, b) => a.join('/').localeCompare(b.join('/')));
}

/**
 * Writes the default files into the store: the host calls it when the folder is new.
 * @param {object} store   the app's FsStore (rooted at its dataDir)
 * @param {{ reset?: boolean, now?: string, story?: (store: object, o: { now: string }) => Promise<unknown> }} [options]
 *   reset: remove everything in the folder first. Without it, a folder that is already seeded is left alone.
 *   story: tests only, a sample story written after the defaults (test/fixtures/sample-story).
 */
export async function seed(store, { reset = false, now = new Date().toISOString(), story = null } = {}) {
  const existing = await store.readYaml(MARKER);
  if (existing && !reset) return { seeded: false, seededAt: existing.seededAt };
  if (reset) {
    // Only what is inside this app's folder: the store refuses any path outside it.
    for (const name of [...await store.list([], { dirs: true }), ...await store.list([])]) await store.remove([name]);
  }
  const files = await defaultFiles();
  for (const segments of files) await store.writeText(segments, await fs.readFile(path.join(DATA_DIR, ...segments), 'utf8'));
  if (story) await story(store, { now });
  await store.writeYaml(MARKER, { seededAt: now, ...(story ? { story: true } : {}) });
  return { seeded: true, seededAt: now, files: files.length };
}

/**
 * Writes any of the lifecycle's default files that is missing, as a start does for a folder that is not new. Never
 * overwrites a file. Returns the files it wrote.
 */
export async function restoreDefaults(store) {
  const restored = [];
  for (const segments of await defaultFiles()) {
    if (await store.exists(segments)) continue;
    await store.writeText(segments, await fs.readFile(path.join(DATA_DIR, ...segments), 'utf8'));
    restored.push(segments.join('/'));
  }
  return restored;
}
