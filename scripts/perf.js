// npm run perf                 the performance check (roadmap Phase 13, test step 4): NooblyJS on TEN TIMES the seed volume,
// npm run perf -- --times 10   and how long the key pages' APIs take. Exits 1 when one is slower than the target.
// npm run perf -- --target 1000 --keep
//
// It works on a temporary data folder (never DATA_DIR): starts NooblyJS once so every app writes its seed, stops it,
// multiplies the lifecycle items and approvals, the Product Factory's specs, ideas and signals, and every day
// of events and audit records, then starts NooblyJS again and times each API as the Owner: one warm-up, then the median
// of five. Offline: no model, no Jira, no Bitbucket.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createApp } from '../app.js';
import { loadConfig } from '../src/config.js';
import { seedFiles } from '../src/seed/index.js';
// CHG-019: KombuisCo writes no sample content; the check runs on the Acme Retail story (a test fixture), in test mode.
import { writeHostStory, sampleStory } from '../test/fixtures/sample-story/index.js';
import { client } from '../test/helpers.js';

const { FsStore } = createRequire(import.meta.url)('nooblyjs-core/src/store/fs-store.js');
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
const TIMES = Math.max(Number(arg('times', 10)) || 10, 1);
const TARGET_MS = Math.max(Number(arg('target', 1000)) || 1000, 1);
const KEEP = process.argv.includes('--keep');
// The Software Factory brings its Product section (/product).
const HOSTED = [
  { package: 'nooblyjs-ai-product', mountPath: '/product', enabled: true },
  { package: 'nooblyjs-ai-design', mountPath: '/design', enabled: true },
  { package: 'nooblyjs-ai-factory', mountPath: '/factory', enabled: true },
  { package: 'nooblyjs-ai-teammate', mountPath: '/teammates', enabled: true },
  { package: 'nooblyjs-ai-infrastructure', mountPath: '/infrastructure', enabled: true },
];
/** The APIs behind the pages people open most (product.md §5.2, §5.3, §5.7). */
const PAGES = [
  ['The frame (every page)', '/api/v1/shell'],
  ['Home · Overview', '/api/v1/home/overview'],
  ['Home · For you', '/api/v1/home/for-you'],
  ['Home · Lifecycle', '/workflows/api/v1/items'],
  ['Home · Approvals', '/workflows/api/v1/approvals'],
  ['Home · Activity', '/api/v1/activity'],
  ['Home · Metrics', '/api/v1/home/metrics'],
  ['An item', '/workflows/api/v1/items/PRD-028'],
  ['Product · Board', '/product/api/v1/board'],
  ['Product · Ideas', '/product/api/v1/ideas'],
  ['Platform · Audit log', '/api/v1/platform/audit'],
  ['Platform · Settings', '/api/v1/platform/settings'],
  ['Teammates', '/teammates/api/v1/teammates'],
  ['Infrastructure · Environments', '/infrastructure/api/v1/environments'],
  // KombuisCo's factory API (K02, R6.1): lists answer from the in-memory index, a record from its file.
  ['KombuisCo · Work items', '/v1/work-items?limit=500'],
  ['KombuisCo · An epic\'s stories', '/v1/work-items?type=story&epic=EP-031'],
  ['KombuisCo · Approvals', '/v1/approvals'],
  ['KombuisCo · Commons posts', '/v1/commons/channels/epic-EP-031/posts'],
  ['KombuisCo · Search', '/v1/search?q=slot+hold'],
  ['KombuisCo · A record', '/v1/work-items/ST-311'],
];
const ENTITY_DIRS = ['system/workflows/items', 'system/workflows/approvals', 'product/specs', 'product/ideas', 'product/signals'];
const STREAM_DIRS = ['system/events', 'system/audit'];

const config = (dataDir) => loadConfig({ DATA_DIR: dataDir, NODE_ENV: 'test', NOOBLY_DEV_LOGIN: 'true', LOG_LEVEL: 'error', PORT: '0', AI_PROVIDER: 'mock' });
async function listen(dataDir, { story = null } = {}) {
  const noobly = await createApp({ config: config(dataDir), sampleStory: story });
  const server = noobly.app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.on('listening', resolve));
  return { noobly, base: `http://127.0.0.1:${server.address().port}`, stop: async () => { server.closeAllConnections?.(); await new Promise((r) => server.close(r)); await noobly.close(); } };
}
async function files(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
    if (e.isDirectory()) out.push(...await files(path.join(dir, e.name)));
    else out.push(path.join(dir, e.name));
  }
  return out;
}
const count = async (dataDir, dirs) => Object.fromEntries(await Promise.all(dirs.map(async (d) => [d, (await files(path.join(dataDir, d))).length])));

/** Copies every entity n-1 more times with new ids, and repeats every event and audit record n-1 more times. */
async function multiply(dataDir, n) {
  // Every id an entity file is named after: a copy's references to another entity point at that entity's copy.
  const ids = [];
  for (const dir of ENTITY_DIRS) for (const f of await files(path.join(dataDir, dir))) if (f.endsWith('.md')) ids.push(path.basename(f, '.md'));
  const longestFirst = [...new Set(ids)].sort((a, b) => b.length - a.length);
  const copyId = (id, k) => (id.startsWith('apr_') ? `${id}c${k}` : `${id}-C${k}`);
  const pattern = new RegExp(`(?<![A-Za-z0-9_-])(${longestFirst.map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![A-Za-z0-9_-])`, 'g');
  for (const dir of ENTITY_DIRS) {
    for (const f of await files(path.join(dataDir, dir))) {
      if (!f.endsWith('.md')) continue;
      const text = await fs.readFile(f, 'utf8');
      for (let k = 1; k < n; k++) await fs.writeFile(path.join(path.dirname(f), `${copyId(path.basename(f, '.md'), k)}.md`), text.replace(pattern, (id) => copyId(id, k)));
    }
  }
  for (const dir of STREAM_DIRS) {
    for (const f of await files(path.join(dataDir, dir))) {
      if (!f.endsWith('.yaml')) continue;
      const text = await fs.readFile(f, 'utf8');
      let more = '';
      for (let k = 1; k < n; k++) more += text.replace(/^id: ((?:evt|aud)_[a-z0-9]+)$/gm, (_, id) => `id: ${id}c${k}`).replace(pattern, (id) => copyId(id, k));
      await fs.appendFile(f, more);
    }
  }
}

/**
 * KombuisCo's factory folder ×n: the sample product and its work-item channel are copied n-1 more times as products
 * delivery-c1 … with every id renumbered (ST-311 becomes ST-1311 in copy 1), so ids stay unique and keep their form.
 */
async function multiplyKombuisCo(dataDir, n) {
  const root = path.join(dataDir, 'system', 'kombuisco');
  const renumber = (text, k) => text.replace(/\b(ID|EP|FT|ST|TK|DEF|ADR|TC|AR|PP|DP|BP|GL|HO|PO)-(\d+)\b/g, (_, p, num) => `${p}-${k}${num}`)
    .replace(/\bdelivery\b/g, `delivery-c${k}`);
  const sources = [...await files(path.join(root, 'products', 'delivery')), ...await files(path.join(root, 'commons', 'channels', 'epic-EP-031'))];
  for (let k = 1; k < n; k++) {
    for (const f of sources) {
      const rel = path.relative(root, f);
      const target = path.join(root, renumber(rel, k));
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, renumber(await fs.readFile(f, 'utf8'), k));
    }
  }
}

// NooblyJS starts once per process (nooblyjs-core's shared services stop for good), so the seed is written by a child:
// node scripts/perf.js --seed <folder>
if (process.argv.includes('--seed')) {
  const dir = arg('seed');
  const store = new FsStore(dir);
  await seedFiles(store);
  await writeHostStory(store, { now: new Date().toISOString() });
  await store.writeYaml(['system', 'config', 'hosted-apps.yaml'], { apps: HOSTED });
  const first = await listen(dir, { story: sampleStory }); // every app writes its defaults and its part of the story
  await first.stop();
  process.exit(0);
}

const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'noobly-perf-'));
let failed = 0;
try {
  const seeded = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--seed', dataDir], { stdio: ['ignore', 'ignore', 'inherit'], timeout: 180_000 });
  if (seeded.status !== 0) throw new Error('The seed could not be written.');
  const before = await count(dataDir, [...ENTITY_DIRS, ...STREAM_DIRS]);
  const seedBytes = (await Promise.all((await files(dataDir)).map((f) => fs.stat(f)))).reduce((n, s) => n + s.size, 0);
  await multiply(dataDir, TIMES);
  await multiplyKombuisCo(dataDir, TIMES);
  const all = await files(dataDir);
  const bytes = (await Promise.all(all.map((f) => fs.stat(f)))).reduce((n, s) => n + s.size, 0);
  const after = await count(dataDir, ENTITY_DIRS);

  const started = performance.now();
  const app = await listen(dataDir);
  const startMs = Math.round(performance.now() - started);
  try {
    const stevie = client(app.base);
    await stevie.signIn('stevie');
    const items = (await stevie.json('/workflows/api/v1/items')).body;
    const itemCount = (items.items ?? items.rows ?? items).length;
    console.log(`KombuisCo on ${TIMES}× the seed: ${all.length} files, ${(bytes / 1024 / 1024).toFixed(1)} MB (the seed is ${(seedBytes / 1024 / 1024).toFixed(1)} MB).`);
    console.log(`  ${ENTITY_DIRS.map((d) => `${d} ${before[d]} → ${after[d]}`).join(' · ')}`);
    console.log(`  every day of events and audit records ×${TIMES} · the lifecycle lists ${itemCount} items · started in ${startMs} ms`);
    console.log(`  KombuisCo: the factory folder's index holds ${app.noobly.kombuisco.index.size} records\n`);
    console.log(`${'Page'.padEnd(34)}${'median'.padStart(9)}${'slowest'.padStart(9)}   target ${TARGET_MS} ms`);
    for (const [label, url] of PAGES) {
      const warm = await stevie.request(url);
      if (warm.status !== 200) { console.log(`${label.padEnd(34)}${'—'.padStart(9)}${'—'.padStart(9)}   NOT MEASURED: ${url} answered ${warm.status}`); failed += 1; continue; }
      await warm.arrayBuffer();
      const took = [];
      for (let i = 0; i < 5; i++) {
        const t = performance.now();
        const res = await stevie.request(url);
        await res.arrayBuffer();
        took.push(performance.now() - t);
      }
      const m = Math.round(median(took));
      const worst = Math.round(Math.max(...took));
      const ok = m <= TARGET_MS;
      if (!ok) failed += 1;
      console.log(`${label.padEnd(34)}${`${m} ms`.padStart(9)}${`${worst} ms`.padStart(9)}   ${ok ? 'ok' : 'TOO SLOW'}`);
    }
  } finally { await app.stop(); }
  console.log(failed ? `\n${failed} of ${PAGES.length} pages missed the target.` : `\nAll ${PAGES.length} pages answer inside ${TARGET_MS} ms.`);
} finally {
  if (KEEP) console.log(`The data folder is kept: ${dataDir}`);
  else await fs.rm(dataDir, { recursive: true, force: true }).catch(() => {});
}
process.exit(failed ? 1 : 0);
