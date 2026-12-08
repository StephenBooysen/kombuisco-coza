// KombuisCo K02: the store library (R2, R3, R5.1). Revisions, atomic writes, lock files, the daily event log and ids.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createStore } from '../../src/kombuisco/store/store.js';
import { createLocks } from '../../src/kombuisco/store/lock.js';
import { createEventLog, parseEvents } from '../../src/kombuisco/store/events.js';
import { createIndex } from '../../src/kombuisco/index/record-index.js';
import { createIds } from '../../src/kombuisco/ids.js';
import { parseMarkdown, serializeMarkdown, setRevisionLine } from '../../src/kombuisco/store/frontmatter.js';
import { resolve, segments, isIgnored } from '../../src/kombuisco/store/paths.js';
import { tempRoot, clock } from './helpers.js';

const STORY = 'products/delivery/epics/EP-031-slots/stories/ST-311-pick-a-slot.md';

async function fresh() {
  const root = await tempRoot();
  return { root, store: createStore({ root, clock }), done: () => fs.rm(root, { recursive: true, force: true }) };
}

test('front matter: parsed and written back, dates stay strings, bad YAML is a 422', () => {
  const text = serializeMarkdown({ id: 'ST-311', type: 'story', at: '2026-12-05T09:31:00Z', revision: 3 }, '## Acceptance criteria\n\n- One');
  const { data, body } = parseMarkdown(text);
  assert.deepEqual(data, { id: 'ST-311', type: 'story', at: '2026-12-05T09:31:00Z', revision: 3 });
  assert.equal(body, '## Acceptance criteria\n\n- One\n');
  assert.equal(parseMarkdown('no front matter').body, 'no front matter');
  assert.throws(() => parseMarkdown('---\nid: [unclosed\n---\n'), (err) => err.status === 422);
});

test('a hand-edited file keeps its comments and quoting when only its revision moves (K02-4)', () => {
  const text = '---\n# a person wrote this\nid: "ST-311"\nrevision: 3\ntitle: \'Pick a slot\'\n---\n\nBody\n';
  assert.equal(setRevisionLine(text, 4, 'md'), text.replace('revision: 3', 'revision: 4'));
  assert.equal(setRevisionLine('---\nid: X\n---\n\nBody\n', 1, 'md'), '---\nid: X\nrevision: 1\n---\n\nBody\n');
  assert.equal(setRevisionLine('Just text\n', 1, 'md'), '---\nrevision: 1\n---\n\nJust text\n');
  assert.equal(setRevisionLine('a: 1 # keep\n', 2, 'yaml'), 'a: 1 # keep\nrevision: 2\n');
});

test('paths: every segment is checked and nothing escapes the folder', () => {
  assert.deepEqual(segments('products/delivery/product.md'), ['products', 'delivery', 'product.md']);
  for (const bad of ['../etc/passwd', 'products/../../x.md', '/abs.md', 'a//b.md', '.hidden/x.md', 'a/.git/x']) {
    assert.throws(() => resolve('/tmp/root', bad), (err) => err.status === 422, bad);
  }
  assert.ok(resolve('/tmp/root', '.kombuisco/ids/EP', { internal: true }).endsWith('/.kombuisco/ids/EP'));
  for (const ignored of ['x.md.lock', 'x.md.tmp-1a2b3c4d', '.kombuisco/ids/EP', 'a/.DS_Store']) assert.ok(isIgnored(ignored), ignored);
  assert.equal(isIgnored('products/delivery/product.md'), false);
});

test('create writes revision 1; update needs If-Match (428), refuses a stale one (409 with the current record) and bumps the revision', async () => {
  const { store, root, done } = await fresh();
  try {
    const created = await store.create(STORY, { id: 'ST-311', type: 'story', title: 'Pick a slot', status: 'draft' }, 'Body', { actor: 'priya-s' });
    assert.equal(created.revision, 1);
    await assert.rejects(store.create(STORY, { id: 'ST-311' }), (err) => err.status === 409 && err.code === 'already-exists');
    await assert.rejects(store.update(STORY, { data: { title: 'x' } }), (err) => err.status === 428 && err.code === 'revision-required');

    const updated = await store.update(STORY, (cur) => ({ data: { ...cur.data, status: 'in-progress' } }), { ifMatch: '1', actor: 'priya-s' });
    assert.equal(updated.revision, 2);
    assert.equal(updated.body, 'Body\n', 'the body is kept when the change leaves it out');

    await assert.rejects(store.update(STORY, (cur) => ({ data: { ...cur.data, status: 'done' } }), { ifMatch: '1' }), (err) => {
      assert.equal(err.status, 409);
      assert.equal(err.code, 'stale-revision');
      assert.equal(err.current.revision, 2);
      assert.equal(err.current.data.status, 'in-progress', 'the current record comes back for merging');
      return true;
    });
    const onDisk = parseMarkdown(await fs.readFile(path.join(root, STORY), 'utf8'));
    assert.equal(onDisk.data.status, 'in-progress', 'nothing was silently overwritten (R2.4)');
    await assert.rejects(store.update('products/none.md', { data: {} }, { ifMatch: '1' }), (err) => err.status === 404);
  } finally {
    await done();
  }
});

test('writes are atomic: a temporary file renamed into place, none left behind (R3.2)', async () => {
  const { store, root, done } = await fresh();
  try {
    await store.create(STORY, { id: 'ST-311', type: 'story' }, 'v1');
    // Fifty updates in a row through one lock: each sees the last one's revision.
    for (let r = 1; r <= 50; r++) await store.update(STORY, (cur) => ({ data: cur.data, body: `v${r + 1}` }), { ifMatch: String(r) });
    const dir = path.dirname(path.join(root, STORY));
    assert.deepEqual(await fs.readdir(dir), ['ST-311-pick-a-slot.md'], 'no .tmp- or .lock files remain');
    assert.equal((await store.read(STORY)).revision, 51);
  } finally {
    await done();
  }
});

test('two processes on one folder: lock files serialize their changes, and one of two writers at a revision loses with 409', async () => {
  const root = await tempRoot();
  try {
    // Two stores with their own locks stand for the core and an integration service (no shared in-process queue).
    const a = createStore({ root, clock });
    const b = createStore({ root, clock, locks: createLocks(root) });
    await a.create(STORY, { id: 'ST-311', type: 'story', n: 0 });
    const results = await Promise.allSettled([
      a.update(STORY, (cur) => ({ data: { ...cur.data, n: 1 } }), { ifMatch: '1', actor: 'core' }),
      b.update(STORY, (cur) => ({ data: { ...cur.data, n: 2 } }), { ifMatch: '1', actor: 'jira-sync' }),
    ]);
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1, 'exactly one write wins');
    assert.equal(results.find((r) => r.status === 'rejected').reason.status, 409);
    assert.equal((await a.read(STORY)).revision, 2);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('a lock that is not freed in time gives 503 store-busy; a stale lock is cleared (K02-5)', async () => {
  const root = await tempRoot();
  try {
    const store = createStore({ root, clock, locks: createLocks(root, { timeoutMs: 150, staleMs: 60_000 }) });
    await store.create(STORY, { id: 'ST-311', type: 'story' });
    const lock = path.join(root, `${STORY}.lock`);
    // Held by a live process (this one's parent): not stale, so the write waits and gives up.
    await fs.writeFile(lock, `${process.ppid} ${(await import('node:os')).hostname()} now\n`);
    await assert.rejects(store.update(STORY, { data: { id: 'ST-311', type: 'story', x: 1 } }, { ifMatch: '1' }), (err) => err.status === 503 && err.code === 'store-busy');
    // Left by a process that has gone: cleared, and the write goes through.
    await fs.writeFile(lock, `999999 ${(await import('node:os')).hostname()} then\n`);
    const ok = await store.update(STORY, { data: { id: 'ST-311', type: 'story', x: 2 } }, { ifMatch: '1' });
    assert.equal(ok.revision, 2);
    // Too old, whoever held it: cleared too.
    const old = createStore({ root, clock, locks: createLocks(root, { timeoutMs: 2000, staleMs: 50 }) });
    await fs.writeFile(lock, `${process.ppid} elsewhere then\n`);
    await new Promise((r) => setTimeout(r, 80));
    assert.equal((await old.update(STORY, { data: { id: 'ST-311', type: 'story', x: 3 } }, { ifMatch: '2' })).revision, 3);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('every write appends one event to the day\'s markdown log, with time-ordered ids (R5.1)', async () => {
  const { store, root, done } = await fresh();
  try {
    await store.create(STORY, { id: 'ST-311', type: 'story', product: 'delivery', epic: 'EP-031' }, '', { actor: 'priya-s' });
    await store.update(STORY, (c) => ({ data: { ...c.data, status: 'done' } }), { ifMatch: '1', actor: 'priya-s' });
    const day = clock.iso().slice(0, 10);
    const text = await fs.readFile(path.join(root, 'events', `${day}.md`), 'utf8');
    assert.match(text, /^---\ntype: event-log\ndate: \d{4}-\d{2}-\d{2}\n---\n/);
    const events = parseEvents(text);
    assert.equal(events.length, 2);
    assert.deepEqual(events.map((e) => e.type), ['record.created', 'record.updated']);
    assert.deepEqual(events.map((e) => e.id), [`${day}.000001`, `${day}.000002`]);
    assert.equal(events[1].record, 'ST-311');
    assert.equal(events[1].epic, 'EP-031');
    assert.equal(events[1].revision, 2);
    assert.equal(events[1].source, 'api');
    assert.deepEqual((await store.events.since(`${day}.000001`)).map((e) => e.id), [`${day}.000002`]);
    assert.deepEqual(await store.events.since('not-an-id'), []);
  } finally {
    await done();
  }
});

test('a second process\'s events reach this one\'s listeners through catchUp, once; a restart does not replay the past', async () => {
  const root = await tempRoot();
  try {
    const mine = createEventLog({ root, clock, locks: createLocks(root) });
    await mine.append({ type: 'record.created', actor: 'a', source: 'api' });
    const restarted = createEventLog({ root, clock, locks: createLocks(root) });
    await restarted.init();
    const heard = [];
    restarted.on((e) => heard.push(e.id));
    await restarted.catchUp();
    assert.deepEqual(heard, [], 'events from before the start are not replayed to listeners');
    await mine.append({ type: 'record.updated', actor: 'jira-sync', source: 'api' });
    await restarted.catchUp();
    await restarted.catchUp();
    assert.equal(heard.length, 1);
    assert.match(heard[0], /\.000002$/);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('ids: the next number is above the counter and the highest id in the index, and two callers never share one (K02-8)', async () => {
  const { store, root, done } = await fresh();
  try {
    const index = createIndex({ root });
    store.onChange((record, rel) => (record ? index.upsert(record) : index.remove(rel)));
    await store.create('products/delivery/epics/EP-031-x/epic.md', { id: 'EP-031', type: 'epic' });
    const ids = createIds({ root, locks: store.locks, index });
    assert.equal(await ids.next('EP'), 'EP-032');
    const many = await Promise.all(Array.from({ length: 20 }, () => ids.next('ST')));
    assert.equal(new Set(many).size, 20);
    assert.equal(await ids.next('RUN', { width: 4 }), 'RUN-0001');
    // Losing the counter loses nothing: the index still knows EP-031.
    await fs.rm(path.join(root, '.kombuisco'), { recursive: true });
    assert.equal(await ids.next('EP'), 'EP-032');
  } finally {
    await done();
  }
});
