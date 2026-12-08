// The seed is idempotent, never overwrites, and --reset starts again. CHG-019: it is the system files KombuisCo needs to run
// and nothing else: no people, teams or history (the Acme Retail story is a test fixture, test/fixtures/sample-story/).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { FsStore, tempDir } from './helpers.js';
import { seedFiles } from '../src/seed/index.js';
import { createPeople } from '../src/services/people.js';
import { createTeams } from '../src/services/teams.js';

test('first seed writes the access matrix and config, and no people, teams or history', async () => {
  const store = new FsStore(await tempDir());
  const written = await seedFiles(store);
  for (const f of ['system/access/roles.yaml', 'system/access/job-title-roles.yaml', 'system/config/hosted-apps.yaml', 'system/config/work-roles.yaml', 'system/platform/model-routes.yaml']) {
    assert.ok(written.includes(f), `missing ${f}`);
  }
  assert.deepEqual(written.filter((f) => /^teams\/people\/|^system\/(events|metrics|platform\/spend|platform\/repositories)\//.test(f)), []);
  assert.deepEqual(await createPeople({ store }).list(), []);
  assert.deepEqual(await createTeams({ store, people: createPeople({ store }) }).list(), []);
  // Nobody's first week names a sample item.
  assert.ok((await store.readYaml(['system', 'config', 'work-roles.yaml'])).roles.every((r) => (r.firstWeek ?? []).length === 0));
});

test('seeding twice writes nothing the second time and keeps edits', async () => {
  const store = new FsStore(await tempDir());
  await seedFiles(store);
  await store.writeText(['system', 'config', 'organisation.yaml'], 'name: Ours\n');
  assert.deepEqual(await seedFiles(store), []);
  assert.equal(await store.readText(['system', 'config', 'organisation.yaml']), 'name: Ours\n');
});

test('--reset wipes DATA_DIR and writes the system files again', async () => {
  const store = new FsStore(await tempDir());
  const first = await seedFiles(store);
  await fs.writeFile(path.join(store.root, 'stray.txt'), 'x');
  const written = await seedFiles(store, { reset: true });
  assert.deepEqual(written.sort(), first.sort());
  await assert.rejects(fs.access(path.join(store.root, 'stray.txt')));
});
