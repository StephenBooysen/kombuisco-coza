// Infrastructure's default files: the apply rules, blueprints, policies, promotion paths, budget and the agent's
// settings. NooblyJS calls seed({ reset: false }) when data/operations/infrastructure/ is new, and restoreDefaults() at
// every other start. There is no sample content (CHG-019): designs, environments, runs, drift and cost come from use.
// The tests bring the INF-031 story themselves (test/fixtures/sample-story/) and hand it in as `story`
// (host.sampleStory.infrastructure).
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
 * Writes the default files into the store.
 * @param {object} store   the app's FsStore (rooted at its dataDir)
 * @param {{ reset?: boolean, now?: () => number|Date, story?: Function }} [options]
 *   reset: remove everything in the folder first. Without it, a folder that is already seeded is left alone.
 *   story: tests only, a sample story written after the defaults ((store, { now }) => Promise).
 */
export async function seed(store, { reset = false, now = () => Date.now(), story = null } = {}) {
  const existing = await store.readYaml(MARKER);
  if (existing && !reset) return { seeded: false, seededAt: existing.seededAt };
  if (reset) {
    // Only what is inside this app's folder: the store refuses any path outside it.
    for (const name of [...await store.list([], { dirs: true }), ...await store.list([])]) await store.remove([name]);
  }
  const at = new Date(now());
  const files = await defaultFiles();
  for (const segments of files) await store.writeText(segments, await fs.readFile(path.join(DATA_DIR, ...segments), 'utf8'));
  if (story) await story(store, { now: at });
  await store.writeYaml(MARKER, { seededAt: at.toISOString(), ...(story ? { story: true } : {}) });
  return { seeded: true, seededAt: at.toISOString(), files: files.length };
}

/**
 * Writes any of the app's default files that is missing, as NooblyJS does at every start for a folder that is not
 * new. Never overwrites a file. Returns the files it wrote.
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
