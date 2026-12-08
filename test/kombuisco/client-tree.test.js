// K07.6 (the VS Code tree views): apps/kombuisco-client/tree.js over a live KombuisCo server. Every view reads the factory
// through the contract, follows every page, and filters what it must filter here. Reads only.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startKombuisCo } from './helpers.js';
import { FactoryTree, WORK_TYPES } from '../../apps/kombuisco-client/tree.js';
import { ApiProblem } from '../../apps/kombuisco-client/records.js';

let k;
let base;
const headers = { 'x-test-person': 'stevie' };
const tree = (h = headers) => new FactoryTree({ base, headers: h });

before(async () => {
  k = await startKombuisCo();
  base = k.base;
});
after(async () => {
  await k?.stop();
});

test('the signed-in person is read from /v1/auth/me, with the roles they hold', async () => {
  const me = await tree().me();
  assert.equal(me.id, 'stevie');
  assert.ok(Array.isArray(me.roles));
});

test('the products view lists the seeded products, every one with an id and a title', async () => {
  const products = await tree().products();
  assert.ok(products.some((p) => p.id === 'delivery'), 'the Delivery product is listed');
  assert.ok(products.every((p) => p.id && p.title));
});

test('a work-items view shows one type; a type that is not a work type is refused', async () => {
  const stories = await tree().workItems('story');
  assert.ok(stories.some((s) => s.id === 'ST-309'));
  assert.ok(stories.every((s) => s.type === 'story'));
  await assert.rejects(tree().workItems('nonsense'), /is not a work type/);
  assert.ok(WORK_TYPES.includes('task'));
});

test('my work: the items whose owner or assignee is this person (the list has no mine filter, so it is filtered here)', async () => {
  const bo = await tree().myWork('bo');
  assert.ok(bo.some((i) => i.id === 'TK-118'), 'TK-118 is assigned to Bo');
  assert.ok(bo.every((i) => i.assignee === 'bo' || i.owner === 'bo'), 'every row names Bo as owner or assignee');
  const nobody = await tree().myWork('nobody-here');
  assert.deepEqual(nobody, []);
});

test('the waiting-for-me view lists the gates in the inbox, each with its record and what blocks it', async () => {
  const gates = await tree().waitingForMe();
  assert.ok(Array.isArray(gates));
  for (const g of gates) {
    assert.ok(g.id && g.gate && g.record, 'a gate has an id, a gate and a record');
    assert.ok(Array.isArray(g.blockedBy));
  }
});

test('the teammates, the Commons channels and a channel\'s posts are read, with no write', async () => {
  const teammates = await tree().teammates();
  assert.ok(teammates.some((t) => t.id === 'ada'));
  const channels = await tree().channels();
  assert.ok(Array.isArray(channels));
  if (channels.length) {
    const posts = await tree().posts(channels[0].id);
    assert.ok(Array.isArray(posts));
  }
});

test('an unknown record or a refused request is an ApiProblem, not a crash', async () => {
  await assert.rejects(tree({ 'x-test-person': 'nobody-here' }).me(), (err) => err instanceof ApiProblem && err.status === 401);
});

test('K07.9: the tree calls only the contract\'s list and me routes', async () => {
  const seen = [];
  const real = globalThis.fetch;
  const t = new FactoryTree({ base, headers, fetch: (url, init) => { seen.push(new URL(url).pathname); return real(url, init); } });
  await t.me();
  await t.products();
  await t.workItems('task');
  await t.myWork('bo');
  await t.waitingForMe();
  await t.teammates();
  await t.channels();
  const allowed = /^\/v1\/(auth\/me|products|work-items|approvals|teammates|commons\/channels(\/[^/]+\/posts)?)$/;
  assert.ok(seen.length > 0);
  assert.ok(seen.every((p) => allowed.test(p)), seen.join(', '));
});
