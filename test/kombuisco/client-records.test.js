// K07.8 and K07.9: the records client (apps/kombuisco-client/records.js). A record opens as markdown, saves back with its
// revision check, and a stale save is caught with the three ways out. The client calls only the OpenAPI contract.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import yaml from 'js-yaml';
import { startKombuisCo } from './helpers.js';
import { RESOURCE, recordPath, openRecord, saveRecord, resolveStale, StaleRevision, ApiProblem, revisionOf } from '../../apps/kombuisco-client/records.js';

let k;
let base;
const as = { headers: { 'x-test-person': 'stevie' } };

before(async () => {
  k = await startKombuisCo();
  base = `${k.base}`;
});
after(async () => {
  await k?.stop();
});

test('a story opens as the markdown file: front matter and body, with its revision as the ETag', async () => {
  const opened = await openRecord(base, 'story', 'ST-309', as);
  assert.match(opened.text, /^---\n/, 'front matter first');
  assert.match(opened.text, /\nid: ST-309\n/);
  assert.equal(typeof opened.revision, 'number');
  assert.equal(revisionOf(opened.etag), opened.revision);
});

test('an edited body saves with the revision it was read at, and the next read has the new revision', async () => {
  const opened = await openRecord(base, 'story', 'ST-309', as);
  const edited = opened.text.replace(/\n---\n/, '\n---\n\nAdded from the editor.\n');
  const saved = await saveRecord(base, 'story', 'ST-309', edited, { ...as, etag: opened.etag });
  assert.equal(saved.revision, opened.revision + 1);
  const again = await openRecord(base, 'story', 'ST-309', as);
  assert.match(again.text, /Added from the editor\./);
});

test('a front matter change in the file is saved as the field it names', async () => {
  const opened = await openRecord(base, 'story', 'ST-309', as);
  const renamed = opened.text.replace(/^title: .*$/m, 'title: Hold a slot for ten minutes (edited)');
  assert.notEqual(renamed, opened.text, 'the title line is in the file');
  await saveRecord(base, 'story', 'ST-309', renamed, { ...as, etag: opened.etag });
  const json = await k.request('/v1/work-items/ST-309', { as: 'stevie' });
  assert.equal(json.body.title, 'Hold a slot for ten minutes (edited)');
});

test('a stale save is caught: the person gets the current text, and can take theirs, reapply mine, or compare', async () => {
  const first = await openRecord(base, 'story', 'ST-310', as);
  const other = await openRecord(base, 'story', 'ST-310', as);
  // Someone else saves first.
  await saveRecord(base, 'story', 'ST-310', other.text.replace(/\n---\n/, '\n---\n\nChanged by someone else.\n'), { ...as, etag: other.etag });

  const mine = first.text.replace(/\n---\n/, '\n---\n\nMy edit.\n');
  let stale = null;
  try {
    await saveRecord(base, 'story', 'ST-310', mine, { ...as, etag: first.etag });
  } catch (err) {
    stale = err;
  }
  assert.ok(stale instanceof StaleRevision, 'the save is refused as stale');
  assert.match(stale.current, /Changed by someone else\./, 'the current text is what the folder holds');
  assert.equal(stale.mine, mine, 'the person\'s own text is kept');

  assert.equal(resolveStale.compare(stale).theirs, stale.current);
  assert.equal(resolveStale.takeTheirs(stale).text, stale.current);

  const reapplied = await resolveStale.reapplyMine(base, 'story', 'ST-310', stale, as);
  assert.equal(reapplied.action, 'reapply-mine');
  const after = await openRecord(base, 'story', 'ST-310', as);
  assert.match(after.text, /My edit\./);
});

test('a change the API refuses (the id) comes back as the problem, not a silent save', async () => {
  const opened = await openRecord(base, 'story', 'ST-311', as);
  const wrongId = opened.text.replace(/^id: .*$/m, 'id: ST-999');
  await assert.rejects(
    () => saveRecord(base, 'story', 'ST-311', wrongId, { ...as, etag: opened.etag }),
    (err) => err instanceof ApiProblem && err.status === 422 && err.code === 'invalid',
  );
});

test('K07.9: every record type maps to a path in the OpenAPI contract, and the client calls no other route', async () => {
  const doc = yaml.load(await fs.readFile(new URL('../../src/kombuisco/api/openapi.yaml', import.meta.url), 'utf8'));
  for (const [type, resource] of Object.entries(RESOURCE)) {
    assert.ok(doc.paths[`/${resource}/{id}`], `${type}: /${resource}/{id} is in the contract`);
    assert.equal(recordPath(type, 'X-1'), `/v1/${resource}/X-1`);
  }
  assert.throws(() => recordPath('post', 'PO-1'), /no API resource/, 'a type with no route is refused, not guessed');
});
