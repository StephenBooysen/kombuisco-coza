// npm run perf:kombuisco                        how far the files-only store goes (kombuisco-application-architecture.md, Scale:
// npm run perf:kombuisco -- --records 200000    "should be tested early with a realistic volume"). Writes N stories across
// npm run perf:kombuisco -- --keep              products and epics into a temporary factory folder, builds the in-memory index,
// and times the key lists, a search and a single record through the /v1 handler (median of five). Exits 1 when one
// is slower than the target. Offline; nothing outside the temporary folder is touched.
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createKombuisCo } from '../src/kombuisco/index.js';

const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
const RECORDS = Math.max(Number(arg('records', 100_000)) || 100_000, 100);
const TARGET_MS = Math.max(Number(arg('target', 1000)) || 1000, 1);
const KEEP = process.argv.includes('--keep');
const PER_EPIC = 50;
const EPICS_PER_PRODUCT = 40;
const WORDS = 'slot hold checkout driver window basket refund voucher stock picker route invoice courier locker parcel label return'.split(' ');

const root = await fs.mkdtemp(path.join(os.tmpdir(), 'kombuisco-scale-'));
const clock = { iso: () => new Date().toISOString() };
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
let failed = 0;

try {
  // Settings only (a blank folder), then the stories written straight to disk: the scale test is about reading.
  const blank = await createKombuisCo({ root, clock, auth: async () => null, watch: false });
  await blank.close();
  const t0 = performance.now();
  const epics = Math.ceil(RECORDS / PER_EPIC);
  let written = 0;
  for (let e = 1; e <= epics && written < RECORDS; e++) {
    const product = `product-${Math.ceil(e / EPICS_PER_PRODUCT)}`;
    const epicId = `EP-${e}`;
    const dir = path.join(root, 'products', product, 'epics', `${epicId}-epic-${e}`);
    await fs.mkdir(path.join(dir, 'stories'), { recursive: true });
    if (e % EPICS_PER_PRODUCT === 1) await fs.writeFile(path.join(root, 'products', product, 'product.md'), `---\nid: ${product}\ntype: product\ntitle: Product ${product}\nrevision: 1\n---\n`);
    await fs.writeFile(path.join(dir, 'epic.md'), `---\nid: ${epicId}\ntype: epic\ntitle: Epic ${e}\nstatus: in-progress\nproduct: ${product}\nrevision: 1\n---\n\nThe epic's PRD.\n`);
    written += 1;
    const batch = [];
    for (let s = 1; s < PER_EPIC && written < RECORDS; s++, written++) {
      const id = `ST-${e * PER_EPIC + s}`;
      const w = (i) => WORDS[(e * 7 + s * 3 + i) % WORDS.length];
      batch.push(fs.writeFile(path.join(dir, 'stories', `${id}.md`),
        `---\nid: ${id}\ntype: story\ntitle: ${w(0)} ${w(1)} for story ${s}\nstatus: ${s % 3 ? 'draft' : 'done'}\nproduct: ${product}\nepic: ${epicId}\nrevision: 1\n---\n\n## Acceptance criteria\n\n- The ${w(2)} shows the ${w(3)}.\n- A ${w(4)} cannot be changed after ${w(5)}.\n`));
    }
    await Promise.all(batch);
  }
  const writeMs = Math.round(performance.now() - t0);

  const heapBefore = process.memoryUsage().heapUsed;
  const t1 = performance.now();
  const auth = async () => ({ id: 'stevie', kind: 'person', can: () => true });
  const kombuisco = await createKombuisCo({ root, clock, auth, watch: false, resume: false });
  const buildMs = Math.round(performance.now() - t1);
  const heapMb = Math.round((process.memoryUsage().heapUsed - heapBefore) / 1024 / 1024);
  const server = http.createServer((req, res) => kombuisco.handle(req, res));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;

  console.log(`KombuisCo's files-only store at ${kombuisco.index.size.toLocaleString('en')} records (${written.toLocaleString('en')} work items in ${epics.toLocaleString('en')} epics).`);
  console.log(`  written in ${writeMs} ms · index built at start-up in ${buildMs} ms · about ${heapMb} MB of heap for the index\n`);
  const PAGES = [
    ['One page of stories', '/v1/work-items?type=story&limit=50'],
    ['The largest page (500)', '/v1/work-items?limit=500'],
    ['An epic\'s stories', `/v1/work-items?type=story&epic=EP-${Math.ceil(epics / 2)}`],
    ['Stories by status', '/v1/work-items?type=story&status=done&limit=50'],
    ['Search, two words', '/v1/search?q=locker+refund'],
    ['A record from its file', `/v1/work-items/ST-${PER_EPIC + 1}`],
  ];
  console.log(`${'Request'.padEnd(28)}${'median'.padStart(9)}${'slowest'.padStart(9)}   target ${TARGET_MS} ms`);
  for (const [label, url] of PAGES) {
    const warm = await fetch(base + url);
    if (warm.status !== 200) { console.log(`${label.padEnd(28)}   NOT MEASURED: ${warm.status}`); failed += 1; continue; }
    await warm.arrayBuffer();
    const took = [];
    for (let i = 0; i < 5; i++) {
      const t = performance.now();
      await (await fetch(base + url)).arrayBuffer();
      took.push(performance.now() - t);
    }
    const m = Math.round(median(took));
    if (m > TARGET_MS) failed += 1;
    console.log(`${label.padEnd(28)}${`${m} ms`.padStart(9)}${`${Math.round(Math.max(...took))} ms`.padStart(9)}   ${m <= TARGET_MS ? 'ok' : 'TOO SLOW'}`);
  }
  server.closeAllConnections?.();
  await new Promise((r) => server.close(r));
  await kombuisco.close();
  console.log(failed ? `\n${failed} of ${PAGES.length} requests missed the target.` : `\nAll ${PAGES.length} requests answer inside ${TARGET_MS} ms.`);
} finally {
  if (KEEP) console.log(`The factory folder is kept: ${root}`);
  else await fs.rm(root, { recursive: true, force: true }).catch(() => {});
}
process.exit(failed ? 1 : 0);
