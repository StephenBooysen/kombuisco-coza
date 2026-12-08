// The Product app's default files: what it needs to run (the standards, the accessibility rules, the portfolio and
// value stream templates, the budget and an empty catalogue to fill in). NooblyJS calls seed({ reset: false }) on the
// first start (an empty data/product/), and restoreDefaults() at every other start.
//
// There is no sample content (CHG-019): specs, ideas and portfolios come from people using KombuisCo. The tests bring the
// PRD-031 story themselves (test/fixtures/sample-story/) and hand it in as `story` (host.sampleStory.product).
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
 * @param {object} store                 the app's FsStore (rooted at its dataDir)
 * @param {{ reset?: boolean, now?: () => string, story?: Function }} [options]
 *   reset: remove everything in the folder first. Without it, a folder that is already seeded is left alone.
 *   story: tests only, a sample story written after the defaults ((store, { now }) => Promise).
 * @returns {Promise<{ seeded: boolean, seededAt: string, files?: number }>}
 */
export async function seed(store, { reset = false, now = () => new Date().toISOString(), story = null } = {}) {
  const existing = await store.readYaml(MARKER);
  if (existing && !reset) return { seeded: false, seededAt: existing.seededAt };
  if (reset) {
    // Only what is inside this app's folder: the store refuses any path outside it.
    const entries = [...await store.list([], { dirs: true }), ...await store.list([])];
    for (const name of entries) await store.remove([name]);
  }
  const files = await defaultFiles();
  for (const segments of files) await store.writeText(segments, await fs.readFile(path.join(DATA_DIR, ...segments), 'utf8'));
  if (story) await story(store, { now });
  const marker = { seededAt: now(), ...(story ? { story: true } : {}) };
  await store.writeYaml(MARKER, marker);
  return { seeded: true, seededAt: marker.seededAt, files: files.length };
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
