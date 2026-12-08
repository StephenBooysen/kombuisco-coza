// K08 task 13: no screen shows the reference screens' sample product. The design (.claude/steering/design/) draws its
// screens with a fictional warehouse product and its people; Kombuis's screens read their content from the data folder
// (owner decision, 2026-12-08), so none of those names may appear in a page, the frame, the layouts or the seed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// What a person sees: the host's pages, modules and frame, the layouts, every app's browser files, and the seed.
const SCANNED = ['public/js', 'public/kombuisco/layouts', 'src/shell', 'src/seed/data', 'src/apps/*/public', 'src/apps/*/src/seed', 'src/apps/*/src/config'];
const TEXT = /\.(js|mjs|html|css|ya?ml|md|json)$/;

async function filesUnder(dir) {
  const out = [];
  let entries = [];
  try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== 'test') out.push(...await filesUnder(full)); } else if (TEXT.test(e.name)) out.push(full);
  }
  return out;
}

async function scannedFiles() {
  const apps = (await fs.readdir(path.join(ROOT, 'src/apps'), { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name);
  const dirs = SCANNED.flatMap((d) => (d.includes('*') ? apps.map((a) => d.replace('*', a)) : [d]));
  return (await Promise.all(dirs.map((d) => filesUnder(path.join(ROOT, d))))).flat();
}

test('no page, layout, frame file or seed file names the design\'s sample product, its people or its repositories', async () => {
  const names = (await fs.readFile(path.join(ROOT, 'test/fixtures/design-sample-names.txt'), 'utf8'))
    .split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  assert.ok(names.length >= 10, 'the list of sample names is there');
  const files = await scannedFiles();
  assert.ok(files.some((f) => f.includes(`${path.sep}pages${path.sep}`)), 'the pages are scanned');
  const found = [];
  for (const file of files) {
    const text = await fs.readFile(file, 'utf8');
    for (const name of names) if (text.includes(name)) found.push(`${path.relative(ROOT, file)}: ${name}`);
  }
  assert.deepEqual(found, []);
});
