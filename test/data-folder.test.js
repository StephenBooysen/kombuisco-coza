// BUG-004: KombuisCo starts on a data folder that lost its data. A data folder that is also a git repository (its .git,
// README and setup scripts at the top) and has no data starts fresh, and a folder that lost a capability folder or a
// default file (hosted-apps.yaml, a template, a policy) gets it back at the next start: the default, never over a file
// that is there.
// CHG-019: KombuisCo writes no sample content, ever: the Acme Retail story is a test fixture (test/fixtures/sample-story/).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { FsStore, tempDir, testConfig, client, pinClock } from './helpers.js';
import { createApp } from '../app.js';
import { prepareData } from '../src/noobly.js';
import { loadConfig } from '../src/config.js';
import { seedFiles, isFreshDataDir, CAPABILITY_FOLDERS, SEED_DIR } from '../src/seed/index.js';
import { writeHostStory, sampleStory } from './fixtures/sample-story/index.js';
import * as lifecycleSeed from '../src/lifecycle/seed/index.js';
import * as productSeed from '../src/apps/product/src/seed/index.js';
import * as designSeed from '../src/apps/design/src/seed/index.js';
import * as operationsSeed from '../src/apps/operations/src/seed/index.js';
import * as infrastructureSeed from '../src/apps/infrastructure/src/seed/index.js';
import * as securitySeed from '../src/apps/security/src/seed/index.js';
import * as qualitySeed from '../src/apps/factory/quality/src/seed/index.js';

const NOW = '2026-12-07T10:00:00.000Z';
const exists = (p) => fs.access(p).then(() => true, () => false);

/** Every file under a folder, as paths relative to it. */
async function filesOf(dir, rel = '') {
  const out = [];
  for (const e of await fs.readdir(path.join(dir, rel), { withFileTypes: true }).catch(() => [])) {
    const next = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...await filesOf(dir, next));
    else out.push(next);
  }
  return out.sort();
}

/** A data folder that is a git repository with its data deleted: only the repository's own files are left. */
async function dataRepository() {
  const dir = await tempDir();
  await fs.mkdir(path.join(dir, '.git'));
  await fs.writeFile(path.join(dir, '.git', 'HEAD'), 'ref: refs/heads/main\n');
  await fs.writeFile(path.join(dir, 'README.md'), '# Our factory data\n');
  await fs.writeFile(path.join(dir, 'setup-environment.sh'), '#!/bin/sh\n');
  return dir;
}

test('BUG-004: a data folder that is a git repository with no data in it starts fresh, and keeps its own files', async () => {
  const dir = await dataRepository();
  // Empty capability folders are not data either.
  await fs.mkdir(path.join(dir, 'product'));
  assert.equal(await isFreshDataDir(dir), true);
  const { fresh, seeded, folders } = await prepareData(testConfig(dir));
  assert.equal(fresh, true);
  for (const f of ['system/config/hosted-apps.yaml', 'system/access/roles.yaml', 'system/config/work-roles.yaml']) assert.ok(seeded.includes(f), `the seed wrote ${f}`);
  assert.deepEqual(folders, CAPABILITY_FOLDERS.filter((f) => f !== 'product'));
  for (const name of CAPABILITY_FOLDERS) assert.ok((await fs.stat(path.join(dir, name))).isDirectory(), `${name}/ is there`);
  assert.equal(await fs.readFile(path.join(dir, 'README.md'), 'utf8'), '# Our factory data\n');
  assert.equal(await fs.readFile(path.join(dir, '.git', 'HEAD'), 'utf8'), 'ref: refs/heads/main\n');
  assert.equal(await isFreshDataDir(dir), false, 'a seeded folder is not fresh');
  await fs.rm(dir, { recursive: true, force: true });
});

test('CHG-019: a fresh start writes the system files only: no people, teams, events, spend or metrics', async () => {
  const dir = await dataRepository();
  const { fresh, seeded } = await prepareData(testConfig(dir));
  assert.equal(fresh, true);
  assert.deepEqual(seeded.filter((f) => !f.startsWith('system/') && !f.startsWith('teams/')), [], 'only system and teams files');
  for (const f of seeded) assert.doesNotMatch(f, /^teams\/people\/|^system\/(events|metrics|platform\/(spend|repositories))\/|squad|platform-team/, `${f} is sample content`);
  assert.deepEqual(seeded.filter((f) => f.startsWith('teams/')).sort(), ['teams/links.yaml', 'teams/scripts.yaml']);
  // The seed folder itself holds nothing else: no sample story to write.
  assert.deepEqual((await filesOf(SEED_DIR)).filter((f) => !f.startsWith('system/')), ['teams/links.yaml', 'teams/scripts.yaml']);
  await fs.rm(dir, { recursive: true, force: true });
});

test('CHG-019: a sample story is refused outside a test run', async () => {
  const dir = await tempDir();
  const config = loadConfig({ DATA_DIR: dir, NODE_ENV: 'development', NOOBLY_DEV_LOGIN: 'true', LOG_LEVEL: 'error', PORT: '0', AI_PROVIDER: 'anthropic', ANTHROPIC_API_KEY: 'x' });
  // This process is a test run (node --test); the config read from a development environment is not, once forced so.
  await assert.rejects(createApp({ config: { ...config, testRun: false }, sampleStory }), /test runs only/);
  assert.equal(await isFreshDataDir(dir), true, 'nothing was written');
  await fs.rm(dir, { recursive: true, force: true });
});

test('BUG-004: a later start makes the folders and system files the data folder lost, as their defaults, and keeps the rest', async () => {
  const dir = await tempDir();
  const store = new FsStore(dir);
  await seedFiles(store);
  // Work people did (in the tests, the sample story's people and teams).
  await writeHostStory(store, { now: NOW });
  for (const rel of ['system/config/hosted-apps.yaml', 'system/access/roles.yaml', 'system/config/work-roles.yaml', 'system/chat/scripts.yaml', 'teams/links.yaml']) {
    await fs.rm(path.join(dir, ...rel.split('/')));
  }
  await fs.writeFile(path.join(dir, 'system', 'config', 'organisation.yaml'), 'name: Ours\n');
  const { fresh, seeded, folders } = await prepareData(testConfig(dir));
  assert.equal(fresh, false);
  assert.deepEqual(folders, ['product', 'design', 'build', 'operations', 'security']);
  for (const rel of ['system/config/hosted-apps.yaml', 'system/access/roles.yaml', 'system/config/work-roles.yaml', 'system/chat/scripts.yaml', 'teams/links.yaml']) {
    assert.ok(seeded.includes(rel), `${rel} was written again`);
  }
  // A system file comes back as the seed has it, and the seed holds no samples.
  for (const rel of ['system/config/hosted-apps.yaml', 'system/chat/scripts.yaml', 'teams/links.yaml']) {
    assert.equal(await store.readText(rel.split('/')), await fs.readFile(path.join(SEED_DIR, ...rel.split('/')), 'utf8'), rel);
  }
  assert.ok((await store.readYaml(['system', 'config', 'work-roles.yaml'])).roles.every((r) => r.firstWeek.length === 0), 'no first-week tasks naming sample items');
  // Nothing that was there is touched.
  assert.equal(await store.readText(['system', 'config', 'organisation.yaml']), 'name: Ours\n');
  assert.ok(await exists(path.join(dir, 'teams', 'people', 'lerato-m', 'PERSON.md')));
  // The next start has nothing to add.
  const again = await prepareData(testConfig(dir));
  assert.deepEqual([again.seeded, again.folders], [[], []]);
  await fs.rm(dir, { recursive: true, force: true });
});

// Each app's default files: what its seed writes, besides its seed.yaml marker (CHG-019: there is nothing else).
const APPS = [
  { name: 'workflows', mod: lifecycleSeed, seedOptions: { now: NOW } },
  { name: 'product', mod: productSeed, seedOptions: { now: () => NOW } },
  { name: 'design', mod: designSeed, seedOptions: { now: () => NOW } },
  { name: 'operations', mod: operationsSeed, seedOptions: { now: () => Date.parse(NOW) } },
  { name: 'infrastructure', mod: infrastructureSeed, seedOptions: { now: () => Date.parse(NOW) } },
  { name: 'security', mod: securitySeed, seedOptions: { now: () => Date.parse(NOW) } },
  { name: 'factory test section', mod: qualitySeed, seedOptions: { now: () => NOW } },
];

for (const { name, mod, seedOptions } of APPS) {
  test(`BUG-004: ${name} writes back the default files it lost, never over a file that is there`, async () => {
    // What a blank seed writes is the app's defaults.
    const reference = await tempDir();
    await mod.seed(new FsStore(reference), seedOptions);
    const defaults = (await filesOf(reference)).filter((f) => f !== 'seed.yaml');
    assert.ok(defaults.length, `${name} has default files`);

    const dir = await tempDir();
    const store = new FsStore(dir);
    await mod.seed(store, seedOptions);
    // A person changed the first default; the rest were deleted.
    const [kept, ...lost] = defaults;
    await fs.writeFile(path.join(dir, ...kept.split('/')), '# changed by a person\n');
    for (const f of lost) await fs.rm(path.join(dir, ...f.split('/')));
    await fs.writeFile(path.join(dir, 'mine.md'), 'my work\n');

    assert.deepEqual((await mod.restoreDefaults(store)).sort(), [...lost].sort());
    for (const f of lost) {
      assert.equal(await fs.readFile(path.join(dir, ...f.split('/')), 'utf8'), await fs.readFile(path.join(reference, ...f.split('/')), 'utf8'), `${f} is the default`);
    }
    assert.equal(await fs.readFile(path.join(dir, ...kept.split('/')), 'utf8'), '# changed by a person\n');
    assert.equal(await fs.readFile(path.join(dir, 'mine.md'), 'utf8'), 'my work\n');
    assert.deepEqual(await mod.restoreDefaults(store), [], 'nothing to write the second time');
    await fs.rm(reference, { recursive: true, force: true });
    await fs.rm(dir, { recursive: true, force: true });
  });
}

// The whole app, started on a data folder whose apps' folders lost their default files: each app writes them back
// as it loads, and nothing else.
let dataDir;
let noobly;
let server;
before(async () => {
  dataDir = await tempDir();
  const store = new FsStore(dataDir);
  const now = await pinClock(store);
  await seedFiles(store);
  await writeHostStory(store, { now });
  await store.writeYaml(['system', 'config', 'hosted-apps.yaml'], { apps: [
    { package: 'nooblyjs-ai-product', mountPath: '/product', enabled: true },
    { package: 'nooblyjs-ai-design', mountPath: '/design', enabled: true },
  ] });
  // Each folder was seeded before (its marker is there) and then lost its default files.
  await store.writeYaml(['product', 'seed.yaml'], { seededAt: NOW, story: true });
  await store.writeYaml(['design', 'seed.yaml'], { seededAt: NOW, story: true });
  await store.writeYaml(['system', 'workflows', 'seed.yaml'], { seededAt: NOW, story: true });
  noobly = await createApp({ config: testConfig(dataDir) });
  server = noobly.app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.on('listening', resolve));
});
after(async () => {
  server?.closeAllConnections?.();
  await new Promise((resolve) => server?.close(resolve));
  await noobly?.close();
  await fs.rm(dataDir, { recursive: true, force: true }).catch(() => {});
});

test('BUG-004: at start each app writes back the default files its folder lost, and nothing else', async () => {
  const files = await filesOf(dataDir);
  for (const f of ['product/templates/portfolio.md', 'product/templates/value-stream.md', 'product/standards.yaml', 'product/accessibility.yaml', 'product/catalogue.yaml', 'design/nfr-catalogue.yaml', 'system/workflows/approval-rules.yaml', 'system/workflows/readiness.yaml']) {
    assert.ok(files.includes(f), `${f} was written back`);
  }
  assert.ok(!files.some((f) => f.startsWith('product/specs/') || f.startsWith('design/items/') || f.startsWith('system/workflows/items/')), 'no sample story is written');
  assert.deepEqual((await new FsStore(dataDir).readYaml(['product', 'catalogue.yaml'])).portfolios, [], 'the catalogue is the blank one');
  // And the apps answer.
  const c = client(`http://127.0.0.1:${server.address().port}`);
  await c.signIn('stevie');
  const portfolio = await c.json('/product/api/v1/settings/templates/portfolio');
  assert.equal(portfolio.status, 200);
  assert.match(portfolio.body.body, /## Key Partners/);
});
