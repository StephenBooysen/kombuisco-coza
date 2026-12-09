// Starting from scratch (npm run seed:blank): a data folder with the system files and NO sample content. NooblyJS and
// every hosted app start on it, every main page answers with nothing in it, and it stays blank. CHG-019: Kombuis writes
// no sample content in any mode; the Acme Retail story is a test fixture (test/fixtures/sample-story/).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createApp } from '../app.js';
import { testConfig, client } from './helpers.js';
import { seedFiles, seedMissing } from '../src/seed/index.js';
import { writeHostStory } from './fixtures/sample-story/index.js';

const { FsStore } = createRequire(import.meta.url)('nooblyjs-core/src/store/fs-store.js');
const SAMPLE = /PRD-0\d\d|IDEA-0\d\d|INF-0\d\d|delivery-squad|lerato|thabo|Juno Park|Otis Fern|web-storefront|sampleData: true|sampleHistory/i;

/** Every file under a folder, with its text. */
async function filesOf(dir, rel = '') {
  const out = [];
  for (const e of await fs.readdir(path.join(dir, rel), { withFileTypes: true }).catch(() => [])) {
    const next = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...await filesOf(dir, next));
    else out.push(next);
  }
  return out;
}

let dataDir;
let noobly;
let server;
let stevie;
before(async () => {
  dataDir = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'noobly-blank-')), 'data');
  // The script itself, as a person runs it.
  const out = execFileSync(process.execPath, ['scripts/seed.js', '--blank', '--owner', 'stevie@example.com', '--name', 'Stevie B'], { env: { ...process.env, DATA_DIR: dataDir }, encoding: 'utf8' });
  assert.match(out, /system files, no sample content/);
  assert.match(out, /First Owner: Stevie B <stevie@example\.com>/);
  await new FsStore(dataDir).writeYaml(['system', 'config', 'hosted-apps.yaml'], { apps: [
    { package: 'nooblyjs-ai-product', mountPath: '/product', enabled: true },
    { package: 'nooblyjs-ai-design', mountPath: '/design', enabled: true },
    { package: 'nooblyjs-ai-factory', mountPath: '/factory', enabled: true },
    { package: 'nooblyjs-ai-infrastructure', mountPath: '/infrastructure', enabled: true },
    { package: 'nooblyjs-ai-teammate', mountPath: '/teammates', enabled: true },
    // K08: every studio has its app, as in the seed's hosted-apps.yaml.
    { package: 'nooblyjs-ai-security', mountPath: '/security', enabled: true },
    { package: 'nooblyjs-ai-operations', mountPath: '/operations', enabled: true },
  ] });
  noobly = await createApp({ config: testConfig(dataDir) });
  server = noobly.app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.on('listening', resolve));
  stevie = client(`http://127.0.0.1:${server.address().port}`);
  await stevie.signIn('stevie');
});
after(async () => {
  server?.closeAllConnections?.();
  await new Promise((resolve) => server?.close(resolve));
  await noobly?.close();
  await fs.rm(path.dirname(dataDir), { recursive: true, force: true }).catch(() => {});
});

// The onboarding copy names example agents by role, and Kombuis shows the teammate hired here (or "your agent teammate")
// in their place (src/services/work-roles.js withTeammate): copy, not data.
const COPY = new Set(['system/config/work-roles.yaml']);

/** Whether a data folder holds sample content: the first data file that matches SAMPLE, outside its comments. */
async function holdsSample(dir) {
  for (const f of (await filesOf(dir)).filter((x) => /\.(md|ya?ml)$/.test(x) && !COPY.has(x))) {
    const data = (await fs.readFile(path.join(dir, f), 'utf8')).split(/\r?\n/).filter((line) => !line.trim().startsWith('#')).join(' ');
    if (SAMPLE.test(data)) return f;
  }
  return null;
}

test('K08: on the blank folder the rail is the nine studios in shell.yaml\'s order, and nothing the frame shows names the design\'s sample product', async () => {
  const { body } = await stevie.json('/api/v1/shell');
  assert.deepEqual(body.rail.map((g) => g.key), ['home', 'product', 'design', 'build', 'ops', 'security', 'commons', 'teammates', 'console']);
  assert.deepEqual(body.rail[0].items.map((i) => i.label), ['For you', 'Approvals inbox', 'Activity', 'Metrics']);
  const names = (await fs.readFile(new URL('./fixtures/design-sample-names.txt', import.meta.url), 'utf8')).split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const shown = JSON.stringify(body) + await (await stevie.get('/')).text() + JSON.stringify((await stevie.json('/api/v1/shell/notices')).body);
  assert.deepEqual(names.filter((n) => shown.includes(n)), []);
  assert.equal(SAMPLE.test(JSON.stringify(body.rail)), false, 'and no Acme Retail story either');
});

test('the blank folder has the system files and one person: the Owner the script was given', async () => {
  const store = new FsStore(dataDir);
  const people = (await stevie.json('/api/v1/platform/members')).body;
  assert.deepEqual(people.members.filter((m) => m.kind === 'person').map((m) => [m.id, m.accessRole]), [['stevie', 'Owner']]);
  assert.equal(people.members.filter((m) => m.kind === 'agent').length, 0, 'no agent teammate is hired');
  // What is there: who may do what, the rules, the budgets and guardrails.
  const roles = await store.readYaml(['system', 'access', 'roles.yaml']);
  assert.deepEqual(roles.roles, ['Viewer', 'Contributor', 'Approver', 'Architect', 'Owner']);
  const settings = (await stevie.json('/api/v1/platform/settings')).body;
  assert.ok(settings.models.routes.length > 0 && settings.guardrails.length > 0 && settings.budgets.systems.length > 0);
  // Lifecycle v3 (Phase 16b): seven rules in the seed (spec, adr, design-handoff, engineering-signoff, build-approval,
  // test-approval, deploy) and five built in (infra-design, devtools-write, outcome-review, threat-model,
  // risk-acceptance); the retired release candidate is not listed.
  assert.equal((await stevie.json('/workflows/api/v1/rules')).body.rules.length, 13); // 13 since accepting an idea (Phase 17)
});

test('every main page answers, with nothing in it', async () => {
  const empty = {
    '/workflows/api/v1/items': (b) => (b.items ?? b.rows ?? []).length,
    '/workflows/api/v1/approvals': (b) => (b.rows ?? b.approvals ?? []).length,
    '/product/api/v1/ideas': (b) => (b.ideas ?? b.rows ?? []).length,
    '/product/api/v1/specs': (b) => (b.specs ?? b.rows ?? []).length,
    '/teammates/api/v1/teammates': (b) => b.teammates.length,
    '/factory/api/v1/runs': (b) => (b.runs ?? b).length,
    '/infrastructure/api/v1/designs': (b) => (b.designs ?? b.rows ?? []).length,
    '/infrastructure/api/v1/environments': (b) => (b.environments ?? b.rows ?? []).length,
    '/api/v1/platform/secrets': (b) => (b.secrets ?? b.rows ?? []).length,
  };
  for (const [url, count] of Object.entries(empty)) {
    const { status, body } = await stevie.json(url);
    assert.equal(status, 200, url);
    assert.equal(count(body), 0, `${url} is not empty`);
  }
  for (const url of ['/api/v1/shell', '/api/v1/home/overview', '/api/v1/home/for-you', '/api/v1/activity', '/api/v1/home/metrics', '/api/v1/home/teams', '/api/v1/platform/containers', '/api/v1/platform/repositories', '/product/api/v1/board', '/product/api/v1/catalogue', '/factory/api/v1/status']) {
    const res = await stevie.request(url);
    const text = await res.text();
    assert.equal(res.status, 200, url);
    assert.doesNotMatch(text, SAMPLE, `${url} shows sample content`);
  }
  const overview = (await stevie.json('/api/v1/home/overview')).body;
  assert.equal(overview.lifecycle.inFlight, 0);
  const metrics = (await stevie.json('/api/v1/home/metrics')).body;
  assert.equal(metrics.tiles.prsMerged.count, 0);
  assert.deepEqual((await stevie.json('/api/v1/platform/containers')).body.images.list, [], 'no made-up base images');
});

test('nothing on disk is sample content, and each app wrote only its system files', async () => {
  const files = await filesOf(dataDir);
  for (const f of files.filter((x) => /\.(md|ya?ml)$/.test(x) && !COPY.has(x))) {
    // Comments are not data (a system file may say where its starting values came from).
    const data = (await fs.readFile(path.join(dataDir, f), 'utf8')).split(/\r?\n/).filter((line) => !line.trim().startsWith('#')).join(' ');
    assert.doesNotMatch(data, SAMPLE, `${f} holds sample content`);
  }
  const top = (dir) => files.filter((f) => f.startsWith(`${dir}/`)).map((f) => f.slice(dir.length + 1).split('/')[0]);
  assert.deepEqual([...new Set(top('system/workflows'))].sort(), ['approval-rules.yaml', 'readiness.yaml', 'seed.yaml']);
  // Product and Design are apps of their own (CHG-009), each in its own folder: system files only.
  assert.deepEqual([...new Set(top('product'))].sort(), ['accessibility.yaml', 'budget.yaml', 'catalogue.yaml', 'portfolios.yaml', 'products.yaml', 'seed.yaml', 'standards.yaml', 'templates', 'themes.yaml']);
  assert.ok(top('design').includes('nfr-catalogue.yaml') && !top('design').includes('items'), 'Design wrote its catalogue, and no design');
  // Infrastructure is an app of its own (CHG-007), in its own folder: system files only.
  assert.ok(top('operations/infrastructure').includes('seed.yaml'), 'Infrastructure wrote its system files');
  assert.ok(!top('operations/infrastructure').some((n) => ['designs', 'environments', 'runs', 'drift', 'cost'].includes(n)));
  const folders = new Set(files.map((f) => f.split('/')[0]));
  assert.ok(folders.has('build') && !['infrastructure', 'product', 'design'].some((n) => top('build').includes(n)), 'nothing in the old folders');
  assert.ok(!top('teams/teammates').includes('teammates') || !(await filesOf(path.join(dataDir, 'teams', 'teammates', 'teammates'))).length, 'nobody is hired');
  assert.ok(top('teams/teammates').includes('skills'), 'the skills library is there');
  assert.ok(!top('build').includes('repos'), 'no demo repository');
  assert.ok(!files.some((f) => f.startsWith('system/events/') && /sampleHistory/.test(f)));
  assert.ok(!files.some((f) => f.startsWith('system/platform/spend/')), 'no sample spend');
  assert.ok(!files.some((f) => f.startsWith('system/metrics/')), 'no sample metrics history');
  // Phase 27 (M-35): no scripted task records anywhere, so the sample story is the only place they appear.
  for (const f of files.filter((x) => /\.(md|ya?ml|json)$/.test(x))) {
    assert.doesNotMatch(await fs.readFile(path.join(dataDir, f), 'utf8'), /mock\/scripted/, `${f} holds a scripted task record`);
  }
});

test('a blank folder stays blank on a later start, and work done in it is real', async () => {
  const store = new FsStore(dataDir);
  const added = await seedMissing(store);
  assert.deepEqual(added, [], `a later start added ${added.join(', ')}`);
  assert.equal(await holdsSample(dataDir), null);
  // The first real thing: a team, made by the Owner.
  const before = (await stevie.json('/api/v1/home/teams')).body;
  assert.equal((before.teams ?? []).length, 0);
});

test('without --delete the script never deletes: a folder with something in it is refused, and --reset moves it aside', async () => {
  const dir = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'noobly-blank2-')), 'data');
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, 'mine.md'), 'keep me');
  const run = (...args) => execFileSync(process.execPath, ['scripts/seed.js', '--blank', ...args], { env: { ...process.env, DATA_DIR: dir }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  assert.throws(() => run(), /is not empty/);
  assert.equal(await fs.readFile(path.join(dir, 'mine.md'), 'utf8'), 'keep me');
  const out = run('--reset');
  const aside = /Moved what was there to (.+)\./.exec(out)?.[1];
  assert.ok(aside, out);
  assert.equal(await fs.readFile(path.join(aside.trim(), 'mine.md'), 'utf8'), 'keep me', 'the old folder is whole, next to the new one');
  assert.equal(await holdsSample(dir), null);
  assert.ok(!(await filesOf(dir)).includes('mine.md'));
});

test('CHG-019: npm run seed writes the system files only, into a new folder or the missing ones into an old one', async () => {
  const dir = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'noobly-seed-')), 'data');
  const run = (...args) => execFileSync(process.execPath, ['scripts/seed.js', ...args], { env: { ...process.env, DATA_DIR: dir }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  assert.match(run(), /Kombuis writes no sample content/);
  const files = await filesOf(dir);
  assert.ok(files.includes('system/config/hosted-apps.yaml') && files.includes('system/access/roles.yaml'));
  assert.ok(!files.some((f) => /^teams\/people\/|^system\/(events|metrics|platform\/spend|platform\/repositories)\//.test(f)), files.join(', '));
  assert.equal(await holdsSample(dir), null);
  // Run again over a person's change: nothing is overwritten, nothing is added.
  await fs.writeFile(path.join(dir, 'system', 'config', 'organisation.yaml'), 'name: Ours\n');
  assert.match(run(), /: 0 files/);
  assert.equal(await fs.readFile(path.join(dir, 'system', 'config', 'organisation.yaml'), 'utf8'), 'name: Ours\n');
  // seedFiles() is the same whatever it is asked: there is no sample story to write.
  const full = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'noobly-full-')), 'data');
  await fs.mkdir(full, { recursive: true });
  const written = await seedFiles(new FsStore(full));
  assert.ok(!written.some((f) => f.startsWith('teams/people/') || f.startsWith('system/events/')), written.join(', '));
  await fs.rm(path.dirname(dir), { recursive: true, force: true });
  await fs.rm(path.dirname(full), { recursive: true, force: true });
});

test('--delete (npm run seed:clear) deletes what was there instead of moving it aside, and leaves the system files', async () => {
  const dir = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'noobly-clear-')), 'data');
  await fs.mkdir(dir, { recursive: true });
  // A folder with sample content in it (written by an earlier version of Kombuis).
  await seedFiles(new FsStore(dir));
  await writeHostStory(new FsStore(dir), { now: new Date().toISOString() });
  assert.ok(await holdsSample(dir));
  const out = execFileSync(process.execPath, ['scripts/seed.js', '--blank', '--delete'], { env: { ...process.env, DATA_DIR: dir }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  assert.match(out, /Deleted everything that was in/);
  assert.deepEqual(await fs.readdir(path.dirname(dir)), ['data'], 'nothing is moved aside');
  assert.equal(await holdsSample(dir), null);
  // Exactly what a blank folder made from nothing has (the test above shows that holds no sample content).
  const fresh = path.join(await fs.mkdtemp(path.join(os.tmpdir(), 'noobly-fresh-')), 'data');
  await fs.mkdir(fresh, { recursive: true });
  await seedFiles(new FsStore(fresh));
  const files = await filesOf(dir);
  assert.deepEqual(files.sort(), (await filesOf(fresh)).sort());
  for (const f of files) {
    assert.equal(await fs.readFile(path.join(dir, f), 'utf8'), await fs.readFile(path.join(fresh, f), 'utf8'), `${f} is not the blank copy`);
  }
});
