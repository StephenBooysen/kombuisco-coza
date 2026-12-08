// CHG-019: KombuisCo writes no sample content. The Acme Retail story lives only in test fixtures (test/fixtures/sample-story/
// and src/apps/<app>/test/fixtures/sample-story/), and reaches KombuisCo only through createApp({ sampleStory }) in a test
// run. A shipped file that imports a story, or a seed folder that holds one, fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['node_modules', 'test', 'tests', '.git', '.claude', '.temp', 'data', 'coverage', 'examples']);
// Development tools that run on a temporary folder in test mode, never on DATA_DIR.
const ALLOWED = new Map([
  ['scripts/perf.js', 'the performance check, on ten times the story in a temporary folder (NODE_ENV=test)'],
]);

function* files(dir, test = () => true) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* files(path.join(dir, entry.name), test);
    } else if (test(entry.name)) yield path.join(dir, entry.name);
  }
}

test('CHG-019: no shipped code imports a sample story', () => {
  const found = [];
  for (const file of files(ROOT, (name) => /\.(c|m)?js$/.test(name))) {
    const rel = path.relative(ROOT, file).replaceAll(path.sep, '/');
    if (ALLOWED.has(rel)) continue;
    if (/from\s+['"][^'"]*sample-story[^'"]*['"]|import\(\s*['"][^'"]*sample-story/.test(fs.readFileSync(file, 'utf8'))) found.push(rel);
  }
  assert.deepEqual(found, []);
});

test('CHG-019: no seed folder holds the sample story: its people, items, findings, designs or teammates', () => {
  const SAMPLE = /PRD-0\d\d|IDEA-0\d\d|INF-0\d\d|FND-0\d\d|STORY-0\d\d|lerato-m|thabo-n|priya-s|naledi-k|delivery-squad|web-storefront|slots-api|Juno Park|Otis Fern|sampleData: true/;
  // The onboarding copy names example agents, which KombuisCo swaps for the teammate hired here (work-roles.js).
  const COPY = new Set(['src/seed/data/system/config/work-roles.yaml']);
  const seedDirs = [path.join(ROOT, 'src', 'seed', 'data'), path.join(ROOT, 'src', 'lifecycle', 'seed', 'data')];
  for (const app of fs.readdirSync(path.join(ROOT, 'src', 'apps'))) {
    for (const dir of [path.join(ROOT, 'src', 'apps', app, 'src', 'seed', 'data'), path.join(ROOT, 'src', 'apps', app, 'quality', 'src', 'seed', 'data')]) {
      if (fs.existsSync(dir)) seedDirs.push(dir);
    }
  }
  const found = [];
  for (const dir of seedDirs.filter((d) => fs.existsSync(d))) {
    for (const file of files(dir)) {
      const rel = path.relative(ROOT, file).replaceAll(path.sep, '/');
      if (COPY.has(rel)) continue;
      const data = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((line) => !line.trim().startsWith('#')).join('\n');
      const hit = SAMPLE.exec(data);
      if (hit) found.push(`${rel}: ${hit[0]}`);
    }
  }
  assert.deepEqual(found, []);
});
