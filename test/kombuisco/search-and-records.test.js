// K08: the Factory API behind the frame's search (Ctrl K) and the record page: GET /v1/search grouped by type, with
// the host's people, and filtered by what the caller may see; GET /v1/records/{id} for any record, and its activity.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startKombuisCo } from './helpers.js';

const PEOPLE = [{ id: 'lerato-m', name: 'Lerato Mokoena', workRole: 'pm' }, { id: 'naledi-k', name: 'Naledi Khumalo', workRole: 'designer' }];
const searchPeople = async (q) => {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return PEOPLE.filter((p) => words.every((w) => `${p.name} ${p.workRole}`.toLowerCase().includes(w)));
};

let k;
before(async () => { k = await startKombuisCo({ searchPeople }); });
after(async () => { await k?.stop(); });

test('search finds a record by its id and by its title, grouped by type, each group with its total', async () => {
  const byId = await k.request('/v1/search?q=EP-031');
  assert.equal(byId.status, 200);
  assert.equal(byId.body.items[0].id, 'EP-031');
  const byTitle = await k.request('/v1/search?q=same-day%20delivery%20slots&per_group=2');
  const epics = byTitle.body.groups.find((g) => g.type === 'epic');
  assert.deepEqual(epics.items.map((i) => i.id), ['EP-031']);
  for (const g of byTitle.body.groups) {
    assert.ok(g.items.length <= 2, `${g.type} keeps to per_group`);
    assert.ok(g.total >= g.items.length);
    for (const item of g.items) assert.equal(item.type, g.type);
  }
  assert.ok(!byTitle.body.groups.some((g) => g.type === 'settings'), 'settings are never search results');
});

test('search puts the people who match first; types narrows it, and a product or epic leaves people out', async () => {
  const res = await k.request('/v1/search?q=lerato');
  assert.equal(res.body.groups[0].type, 'person');
  assert.deepEqual(res.body.groups[0].items, [{ id: 'lerato-m', type: 'person', title: 'Lerato Mokoena', name: 'Lerato Mokoena', work_role: 'pm' }]);
  const onlyPeople = await k.request('/v1/search?q=lerato&types=person');
  assert.deepEqual(onlyPeople.body.groups.map((g) => g.type), ['person']);
  assert.deepEqual(onlyPeople.body.items, [], 'no records when only people are asked for');
  const noPeople = await k.request('/v1/search?q=lerato&types=epic,story');
  assert.ok(noPeople.body.groups.every((g) => ['epic', 'story'].includes(g.type)));
  const inProduct = await k.request('/v1/search?q=lerato&product=delivery');
  assert.ok(!inProduct.body.groups.some((g) => g.type === 'person'));
  assert.equal((await k.request('/v1/search?q=lerato', { as: 'nobody' })).status, 403, 'search needs the read permission');
});

test('records/{id} serves any record by its id, but not settings, and not what is in a channel the caller may not see', async () => {
  const epic = await k.request('/v1/records/EP-031');
  assert.equal(epic.status, 200);
  assert.equal(epic.body.type, 'epic');
  assert.match(epic.body.body, /\S/);
  assert.ok(epic.headers.get('etag'));
  assert.equal((await k.request('/v1/records/AR-001')).body.kind, 'prd');
  assert.equal((await k.request('/v1/records/PO-002')).body.type, 'post');
  assert.equal((await k.request('/v1/records/NO-1')).status, 404);
  const settings = (await k.request('/v1/search?q=factory&types=settings')).body.items;
  assert.deepEqual(settings, []);
  const made = await k.request('/v1/commons/channels', { as: 'jeff-jefferson', method: 'POST', json: { kind: 'security', id: 'sec-k08', title: 'A finding' } });
  assert.equal(made.status, 201);
  assert.equal((await k.request('/v1/records/sec-k08', { as: 'jeff-jefferson' })).status, 200);
  assert.equal((await k.request('/v1/records/sec-k08', { as: 'viewer' })).status, 404, 'a restricted channel is not found, not forbidden');
});

test('records/{id}/activity: the log\'s events about the record, newest first', async () => {
  const patched = await k.request('/v1/work-items/ST-309', { method: 'PATCH', headers: { 'if-match': '"1"' }, json: { status: 'in-progress' } });
  assert.equal(patched.status, 200);
  const res = await k.request('/v1/records/ST-309/activity');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.items.map((e) => e.type).slice(0, 2), ['record.updated', 'record.created']);
  assert.ok(res.body.items.every((e) => e.record === 'ST-309'));
  assert.equal((await k.request('/v1/records/ST-309/activity?limit=1')).body.items.length, 1);
  assert.equal((await k.request('/v1/records/NO-1/activity')).status, 404);
});
