// KombuisCo K02: the in-memory index, BM25 search and the file watcher (R4), and agent runs that resume after a crash (R5.3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createIndex } from '../../src/kombuisco/index/record-index.js';
import { createStore } from '../../src/kombuisco/store/store.js';
import { createLocks } from '../../src/kombuisco/store/lock.js';
import { parseEvents } from '../../src/kombuisco/store/events.js';
import { parseMarkdown } from '../../src/kombuisco/store/frontmatter.js';
import { tokenize } from '../../src/kombuisco/index/search.js';
import { startKombuisCo, tempRoot, clock, eventually } from './helpers.js';

const ST309 = 'products/delivery/epics/EP-031-same-day-delivery-slots/stories/ST-309-see-the-slots-left-today.md';
const dayLog = async (root) => parseEvents(await fs.readFile(path.join(root, 'events', `${clock.iso().slice(0, 10)}.md`), 'utf8'));

test('the seed writes the folder layout of the architecture, and the index holds every record with no problems (task 6, R4.1)', async () => {
  const k = await startKombuisCo({ watch: false });
  try {
    for (const dir of ['settings', 'settings/teammates', 'settings/integrations', 'products/delivery', 'commons/channels', 'teammates/ada/memory', 'events', 'integrations/bitbucket']) {
      assert.ok((await fs.stat(path.join(k.root, dir))).isDirectory(), dir);
    }
    for (const file of ['factory', 'auth', 'access', 'models', 'quality-gates']) assert.ok(await fs.stat(path.join(k.root, 'settings', `${file}.yaml`)), file);
    const stats = k.kombuisco.index.stats();
    assert.equal(stats.records, k.kombuisco.seeded.length);
    assert.deepEqual(stats.problems, []);
    assert.equal(stats.types.story, 4);
    assert.equal(stats.types.teammate, 16, 'the sixteen starting teammates (K04.8)');
    assert.equal(stats.types.settings, 6);
    assert.equal(k.kombuisco.index.get('EP-031').status, 'waiting-for-approval');
    assert.equal(k.kombuisco.index.get('teammates/ada/memory'), null);
    // No reference sample product in the seed (K01.8, R6.2): the Acme story only.
    const all = JSON.stringify(k.kombuisco.index.list({}).map((e) => e.data));
    assert.doesNotMatch(all, /Warehouse OS|wave picking|Priya Naidoo/i);
  } finally {
    await k.stop();
  }
});

test('CHG-019: a new factory folder gets the settings only, with no sample content', async () => {
  const k = await startKombuisCo({ story: false, watch: false });
  try {
    assert.deepEqual(Object.keys(k.kombuisco.index.stats().types), ['settings']);
    const access = await k.kombuisco.store.read('settings/access.yaml');
    assert.deepEqual(access.data.people, {});
  } finally {
    await k.stop();
  }
});

test('the index is never the source of truth: built again from the files, it holds every record exactly (R4.2)', async () => {
  const k = await startKombuisCo({ watch: false });
  try {
    const before = k.kombuisco.index.snapshot();
    const other = createIndex({ root: k.root });
    await other.build();
    assert.deepEqual(other.snapshot(), before);
    // Throwing the live one away and building it again changes nothing either.
    await k.kombuisco.index.build();
    assert.deepEqual(k.kombuisco.index.snapshot(), before);
  } finally {
    await k.stop();
  }
});

test('BM25 search: plurals fold, the title counts most, filters apply, and a stop word finds nothing', async () => {
  assert.deepEqual(tokenize('The slots and policies'), ['slot', 'policy']);
  const k = await startKombuisCo({ watch: false });
  try {
    const hits = k.kombuisco.index.query('hold a slot while paying', {}, 5);
    assert.equal(hits[0].id, 'ST-310');
    assert.ok(hits[0].score > hits[1].score);
    assert.deepEqual(k.kombuisco.index.query('slot', { types: ['task'] }).map((h) => h.type).filter((t) => t !== 'task'), []);
    assert.deepEqual(k.kombuisco.index.query('the'), []);
  } finally {
    await k.stop();
  }
});

test('a file edited by hand reaches the index within a second, moves the revision and is logged as source: file (R4.3, K02-4)', async () => {
  const k = await startKombuisCo();
  try {
    const full = path.join(k.root, ST309);
    const before = await fs.readFile(full, 'utf8');
    const started = Date.now();
    await fs.writeFile(full, before.replace('status: draft', 'status: in-progress').replace('title: See the slots left today', '# edited by hand\ntitle: See the slots left today'));
    await eventually(() => assert.equal(k.kombuisco.index.get('ST-309').status, 'in-progress'), { ms: 1000 });
    assert.ok(Date.now() - started < 1000, 'within one second');
    await k.kombuisco.watcher.settled();
    const entry = k.kombuisco.index.get('ST-309');
    assert.equal(entry.revision, 2, 'one above the revision the index knew');
    const after = await fs.readFile(full, 'utf8');
    assert.match(after, /# edited by hand/, 'the person\'s comment is kept');
    assert.match(after, /^revision: 2$/m);
    const logged = (await dayLog(k.root)).filter((e) => e.record === 'ST-309');
    assert.equal(logged.length, 2, 'the seed\'s create and the hand edit, nothing for the watcher\'s own revision line');
    assert.equal(logged[1].source, 'file');
    assert.equal(logged[1].type, 'record.changed');
    // A client that read revision 1 before the hand edit now gets 409, not a silent overwrite.
    const stale = await k.request('/v1/work-items/ST-309', { method: 'PATCH', headers: { 'if-match': '"1"' }, json: { status: 'done' } });
    assert.equal(stale.status, 409);
  } finally {
    await k.stop();
  }
});

test('a new file by hand gets revision 1; a deleted one leaves the index; a damaged one is listed as a problem', async () => {
  const k = await startKombuisCo();
  try {
    const rel = 'products/delivery/ideas/ID-200-by-hand.md';
    await fs.writeFile(path.join(k.root, rel), '---\nid: ID-200\ntype: idea\ntitle: Written in an editor\nproduct: delivery\n---\n\nHello\n');
    await eventually(() => assert.equal(k.kombuisco.index.get('ID-200')?.revision, 1));
    await k.kombuisco.watcher.settled();
    assert.equal(parseMarkdown(await fs.readFile(path.join(k.root, rel), 'utf8')).data.revision, 1);

    await fs.writeFile(path.join(k.root, rel), '---\nid: [ID-200\n---\n');
    await eventually(() => assert.match(k.kombuisco.index.stats().problems.find((p) => p.path === rel)?.reason ?? '', /not valid YAML/));
    assert.equal(k.kombuisco.index.get('ID-200'), null);
    // Mended by hand with its old revision still in it: the revision still moves on, past the one the index last knew.
    await fs.writeFile(path.join(k.root, rel), '---\nid: ID-200\ntype: idea\ntitle: Mended\nproduct: delivery\nrevision: 1\n---\n');
    await eventually(() => assert.equal(k.kombuisco.index.get('ID-200')?.revision, 2));

    await fs.rm(path.join(k.root, rel));
    await eventually(() => assert.equal(k.kombuisco.index.stats().problems.find((p) => p.path === rel), undefined));
    await fs.rm(path.join(k.root, ST309));
    await eventually(() => assert.equal(k.kombuisco.index.get('ST-309'), null));
    await k.kombuisco.watcher.settled();
    assert.ok((await dayLog(k.root)).some((e) => e.type === 'record.removed' && e.record === 'ST-309' && e.source === 'file'));
  } finally {
    await k.stop();
  }
});

test('a write by another process through the store library reaches the index with no second event (an integration service)', async () => {
  const k = await startKombuisCo();
  try {
    const service = createStore({ root: k.root, clock, locks: createLocks(k.root) });
    await service.update(ST309, (c) => ({ data: { ...c.data, status: 'approved' } }), { ifMatch: '1', actor: 'jira-sync' });
    await eventually(() => assert.equal(k.kombuisco.index.get('ST-309').status, 'approved'));
    await k.kombuisco.watcher.settled();
    assert.equal(k.kombuisco.index.get('ST-309').revision, 2, 'its revision, not bumped again');
    const logged = (await dayLog(k.root)).filter((e) => e.record === 'ST-309');
    assert.deepEqual(logged.map((e) => [e.type, e.actor]), [['record.created', 'seed'], ['record.updated', 'jira-sync']]);
  } finally {
    await k.stop();
  }
});

test('two files with one id: the first (in path order) holds it, the other is a problem until the first goes', async () => {
  const k = await startKombuisCo({ watch: false });
  try {
    const copy = 'products/delivery/ideas/ID-077-copy.md';
    await fs.copyFile(path.join(k.root, 'products/delivery/ideas/ID-077-let-shoppers-pick-a-delivery-slot.md'), path.join(k.root, copy));
    await k.kombuisco.index.build();
    assert.match(k.kombuisco.index.stats().problems[0].reason, /duplicate id ID-077/);
    assert.equal(k.kombuisco.index.get('ID-077').path, copy, '"ID-077-copy" sorts before "ID-077-let-…"');
    k.kombuisco.index.remove(copy);
    assert.equal(k.kombuisco.index.get('ID-077').path, 'products/delivery/ideas/ID-077-let-shoppers-pick-a-delivery-slot.md');
    assert.deepEqual(k.kombuisco.index.stats().problems, []);
  } finally {
    await k.stop();
  }
});

test('an agent run is one markdown file, and after a crash it resumes from its file without repeating finished steps (R5.3)', async () => {
  const root = await tempRoot();
  const calls = { prepare: 0, write: 0 };
  // The first process: step "prepare" finishes, step "write" never does (the process dies there).
  const first = await startKombuisCo({ root, watch: false });
  first.kombuisco.runs.register('draft-notes', async (ctx) => {
    const prepared = await ctx.step('prepare', async () => { calls.prepare += 1; return { stories: 4 }; });
    await ctx.step('write', () => new Promise(() => {}));
    return prepared;
  });
  const run = await first.kombuisco.runs.start({ kind: 'draft-notes', record: 'EP-031', actor: 'priya-s' });
  await eventually(async () => assert.equal((await first.kombuisco.store.read(run.path)).data.steps?.[0]?.name, 'prepare'));
  const crashed = await first.kombuisco.store.read(run.path);
  assert.equal(crashed.data.status, 'running');
  assert.match(run.path, /^runs\/\d{4}-\d{2}-\d{2}\/RUN-0001\.md$/);
  // Abandon the first process without letting it finish (its server closes; the hanging step is dropped).
  first.kombuisco.runs.settled = async () => {};
  await first.stop({ keep: true });

  // The second process starts on the same folder, knows the kind, and resumes the run.
  const second = await startKombuisCo({ root, watch: false, resume: false });
  try {
    second.kombuisco.runs.register('draft-notes', async (ctx) => {
      const prepared = await ctx.step('prepare', async () => { calls.prepare += 1; return { stories: 99 }; });
      await ctx.step('write', async () => { calls.write += 1; return { notes: prepared.stories }; });
      return { notes: prepared.stories };
    });
    assert.deepEqual(await second.kombuisco.runs.resumeAll(), [run.id]);
    await second.kombuisco.runs.settled();
    const done = await second.kombuisco.store.read(run.path);
    assert.equal(done.data.status, 'done');
    assert.equal(done.data.attempts, 2);
    assert.deepEqual(done.data.result, { notes: 4 }, 'the recorded output of "prepare" was used');
    assert.deepEqual(calls, { prepare: 1, write: 1 }, 'the finished step did not run again');
    assert.match(done.body, /resumed \(attempt 2\)/);
  } finally {
    await second.stop();
  }
});
