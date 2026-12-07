// The Test section's default files (Phase 16d): the test policy, which the section needs to run. The Factory calls
// seed({ reset: false }) when the section's folder is new, and restoreDefaults() at every other start. There is no
// sample content (CHG-019): test analyses come from testers and their teammates. The tests bring the seed story's
// analysis of STORY-027-1 themselves (test/fixtures/sample-story/) and hand it in as `story` (host.sampleStory.quality).
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
const MARKER = ['seed.yaml'];
/** What the section needs to run. */
const SYSTEM = ['test-policy.yaml'];

/** Writes the policy (and a test run's `story` after it). Without `reset`, a seeded folder is left alone. */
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
 * Writes any of the section's default files (what it needs to run: SYSTEM) that is missing, as NooblyJS does at every
 * start for a folder that is not new. Never overwrites a file. Returns the files it wrote.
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
