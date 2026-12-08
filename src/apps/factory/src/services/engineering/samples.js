// @ts-check
// The test runs and defects the Engineering and Test pages show (CHG-008), from the Factory's folder:
// data/build/testing/runs.yaml and data/build/testing/defects/*.md, Markdown with YAML front matter and YAML, so a person
// can read and change them. Phases 16e and 20 record them for real. KombuisCo writes no sample ones (CHG-019): the tests
// bring the seed story's (test/fixtures/sample-story/samples.js).
//
//   readSamples(home)   the runs and defects that are there
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { FsStore } = require('nooblyjs-core/src/store/fs-store.js');

/** One folder of Markdown documents, by their front matter's `key`. */
async function docs(store, folder, key) {
  const out = new Map();
  for (const name of (await store.list(folder)).filter((n) => n.endsWith('.md'))) {
    const doc = await store.readDoc([...folder, name]).catch(() => null);
    if (doc?.data?.[key]) out.set(doc.data[key], { ...doc.data, body: String(doc.body ?? '').trim() });
  }
  return out;
}

/**
 * What the Engineering and Test pages read, fresh on every call so an edit to a file shows at once.
 * @param {string} home
 */
export async function readSamples(home) {
  const store = new FsStore(home);
  const [defects, runsDoc] = await Promise.all([
    docs(store, ['testing', 'defects'], 'id'),
    store.readYaml(['testing', 'runs.yaml']).catch(() => null),
  ]);
  const runs = (/** @type {any} */ (runsDoc)?.runs ?? []).filter((r) => r?.id).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return { defects: [...defects.values()].sort((a, b) => a.id.localeCompare(b.id)), runs };
}
