// @ts-check
// The seed story's sample engineering and test files (CHG-008): STORY-027-1's application architecture, its test runs
// and its defects. A test fixture (CHG-019): KombuisCo itself never writes them.
//
//   seedSamples(home, { now })   copies ./samples/ into the Factory's folder, times moved to now
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SAMPLES = fileURLToPath(new URL('./samples/', import.meta.url));
// The seed story's "now" (test/fixtures/sample-story/times.js at the solution root).
const ANCHOR = '2026-10-09T10:00:00.000Z';
const ISO = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z/g;

/** Every file under a folder, as paths relative to it. */
function filesUnder(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => path.relative(dir, path.join(e.parentPath, e.name)))
    .sort();
}

/**
 * Copies the sample files that are missing into the Factory's folder, each time moved by the same amount so the
 * sample reads as recent ("tested yesterday") whenever it is written.
 * @param {string} home   the Factory's data folder (FACTORY_HOME)
 * @param {{ now?: () => number }} [options]
 * @returns {string[]} the files written
 */
export function seedSamples(home, { now = () => Date.now() } = {}) {
  const shift = now() - Date.parse(ANCHOR);
  const wrote = [];
  for (const rel of filesUnder(SAMPLES)) {
    const to = path.join(home, rel);
    if (fs.existsSync(to)) continue;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    const text = fs.readFileSync(path.join(SAMPLES, rel), 'utf8');
    fs.writeFileSync(to, text.replace(ISO, (iso) => new Date(Date.parse(iso) + shift).toISOString()));
    wrote.push(rel);
  }
  return wrote;
}
