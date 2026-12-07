// The Design section's default files (Phase 16c): the NFR catalogue, which Design needs to run. NooblyJS calls
// seed({ reset: false }) when the folder is new, and restoreDefaults() at every other start. There is no sample
// content (CHG-019): designs come from people and their teammates. The tests bring the sample story's design of
// PRD-027 themselves (test/fixtures/sample-story/) and hand it in as `story` (host.sampleStory.design).
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
const MARKER = ['seed.yaml'];
/** What the section needs to run. */
const SYSTEM = ['nfr-catalogue.yaml'];

/**
 * Writes the catalogue (and a test run's `story` after it) into the store. Without `reset`, a folder that is already
 * seeded is left alone; with it, everything in the folder is removed first (only inside this section's folder: the
 * store refuses any other path).
 */
export async function seed(store, { reset = false, now = () => new Date().toISOString(), story = null } = {}) {
  const existing = await store.readYaml(MARKER);
  if (existing && !reset) return { seeded: false, seededAt: existing.seededAt };
  if (reset) for (const name of [...await store.list([], { dirs: true }), ...await store.list([])]) await store.remove([name]);
  for (const rel of SYSTEM) await store.writeText(rel.split('/'), await fs.readFile(path.join(DATA_DIR, rel), 'utf8'));
  const at = now();
  if (story) await story(store, { now: at });
  await store.writeYaml(MARKER, { seededAt: at, ...(story ? { story: true } : {}) });
  return { seeded: true, seededAt: at, files: SYSTEM.length };
}

/**
 * Writes any of the section's default files that is missing, as NooblyJS does at every start for a folder that is not
 * new. Never overwrites a file. Returns the files it wrote.
 */
export async function restoreDefaults(store) {
  const restored = [];
  for (const rel of SYSTEM) {
    const segments = rel.split('/');
    if (await store.exists(segments)) continue;
    await store.writeText(segments, await fs.readFile(path.join(DATA_DIR, ...segments), 'utf8'));
    restored.push(rel);
  }
  return restored;
}
