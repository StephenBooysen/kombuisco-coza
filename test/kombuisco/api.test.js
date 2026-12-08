// KombuisCo K02: the /v1 Factory API on its own node:http server (no host). Revisions over HTTP (R2), problem details
// (R1.3), creating records with ids and paths (K02-8, K02-9), the Commons' restricted channel, settings, and the event
// stream with Last-Event-ID (R5.2). The test script of the spec is steps 1, 2, 3 and 5 here; step 4 is in index.test.js.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { startKombuisCo, openStream, eventually } from './helpers.js';

let k;
before(async () => { k = await startKombuisCo(); });
after(async () => { await k?.stop(); });

const problemShape = (res, status, code) => {
  assert.equal(res.status, status);
  assert.match(res.type, /^application\/problem\+json/);
  assert.equal(res.body.type, `/v1/problems/${code}`);
  assert.equal(res.body.status, status);
  assert.equal(typeof res.body.title, 'string');
  assert.equal(typeof res.body.detail, 'string');
};

test('a record comes back as its front matter, body and path, with its revision as the ETag; as markdown on request', async () => {
  const res = await k.request('/v1/work-items/ST-311');
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('etag'), '"1"');
  assert.equal(res.body.id, 'ST-311');
  assert.equal(res.body.epic, 'EP-031');
  assert.equal(res.body.revision, 1);
  assert.match(res.body.body, /## Acceptance criteria/);
  assert.match(res.body.path, /stories\/ST-311-pick-a-slot-at-checkout\.md$/);
  const md = await k.request('/v1/work-items/ST-311', { headers: { accept: 'text/markdown' } });
  assert.match(md.type, /^text\/markdown/);
  assert.equal(md.body, await fs.readFile(path.join(k.root, res.body.path), 'utf8'));
  assert.equal(md.headers.get('etag'), '"1"');
});

test('test script 1 and 2: PATCH without If-Match is 428; with a stale one 409 and the current record; If-Match: * is refused', async () => {
  problemShape(await k.request('/v1/work-items/ST-312', { method: 'PATCH', json: { status: 'in-progress' } }), 428, 'revision-required');
  problemShape(await k.request('/v1/work-items/ST-312', { method: 'PATCH', headers: { 'if-match': '*' }, json: { status: 'in-progress' } }), 428, 'revision-required');

  const ok = await k.request('/v1/work-items/ST-312', { method: 'PATCH', headers: { 'if-match': '"1"', 'content-type': 'application/merge-patch+json' }, json: { status: 'in-progress', points: 3 } });
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('etag'), '"2"');
  assert.equal(ok.body.points, 3);
  assert.equal(ok.body.updated_by, 'stevie');

  const stale = await k.request('/v1/work-items/ST-312', { method: 'PATCH', headers: { 'if-match': '"1"' }, json: { status: 'done' } });
  problemShape(stale, 409, 'stale-revision');
  assert.equal(stale.headers.get('etag'), '"2"');
  assert.equal(stale.body.current.revision, 2);
  assert.equal(stale.body.current.status, 'in-progress');
  assert.equal(stale.body.current.points, 3);

  // Merging into the current record and sending its revision works; null removes a field (RFC 7396).
  const merged = await k.request('/v1/work-items/ST-312', { method: 'PATCH', headers: { 'if-match': stale.headers.get('etag') }, json: { status: 'done', points: null, body: 'Rewritten.' } });
  assert.equal(merged.status, 200);
  assert.equal(merged.body.status, 'done');
  assert.equal('points' in merged.body, false);
  assert.equal(merged.body.body, 'Rewritten.\n');
});

test('a PATCH cannot change what names or places a record, or set a status the type does not have (422)', async () => {
  for (const [field, value] of [['id', 'ST-999'], ['type', 'epic'], ['product', 'other'], ['epic', 'EP-999'], ['revision', 7], ['path', 'x.md']]) {
    const res = await k.request('/v1/work-items/ST-309', { method: 'PATCH', headers: { 'if-match': '"1"' }, json: { [field]: value } });
    problemShape(res, 422, 'invalid');
    assert.equal(res.body.field, field);
  }
  problemShape(await k.request('/v1/work-items/ST-309', { method: 'PATCH', headers: { 'if-match': '"1"' }, json: { status: 'shipped' } }), 422, 'invalid');
  // Sending the record back as it was (id, type, path and all) is fine.
  const current = (await k.request('/v1/work-items/ST-309')).body;
  const same = await k.request('/v1/work-items/ST-309', { method: 'PATCH', headers: { 'if-match': '"1"' }, json: { ...current, title: 'See the slots left today, by hour' } });
  assert.equal(same.status, 200);
  assert.equal(same.body.revision, 2);
});

test('creating work items: the next id of the type, the folder of the layout, an epic for stories, a product for everything', async () => {
  const story = await k.request('/v1/work-items', { method: 'POST', as: 'priya-s', json: { type: 'story', product: 'delivery', epic: 'EP-031', title: 'Remind me before my slot', approvers: ['lerato-m'] } });
  assert.equal(story.status, 201);
  assert.equal(story.body.id, 'ST-313');
  assert.equal(story.body.revision, 1);
  assert.equal(story.body.created_by, 'priya-s');
  assert.equal(story.headers.get('location'), '/v1/work-items/ST-313');
  assert.equal(story.body.path, 'products/delivery/epics/EP-031-same-day-delivery-slots/stories/ST-313-remind-me-before-my-slot.md');
  const epic = await k.request('/v1/work-items', { method: 'POST', json: { type: 'epic', product: 'delivery', title: 'Click and collect' } });
  assert.equal(epic.body.id, 'EP-032');
  assert.equal(epic.body.path, 'products/delivery/epics/EP-032-click-and-collect/epic.md');
  const idea = await k.request('/v1/work-items', { method: 'POST', json: { type: 'idea', product: 'delivery', title: 'Lockers at stations' } });
  assert.equal(idea.body.id, 'ID-091');
  problemShape(await k.request('/v1/work-items', { method: 'POST', json: { type: 'story', product: 'delivery', title: 'No epic' } }), 422, 'invalid');
  problemShape(await k.request('/v1/work-items', { method: 'POST', json: { type: 'story', product: 'nowhere', epic: 'EP-031', title: 'x' } }), 422, 'invalid');
  problemShape(await k.request('/v1/work-items', { method: 'POST', json: { type: 'bug', product: 'delivery', title: 'x' } }), 422, 'invalid');
  // Lists filter by type, epic and status, and search ranks by BM25.
  const stories = await k.request('/v1/work-items?type=story&epic=EP-031');
  assert.deepEqual(stories.body.items.map((i) => i.id), ['ST-309', 'ST-310', 'ST-311', 'ST-312', 'ST-313']);
  assert.equal('body' in stories.body.items[0], false, 'lists carry no body');
  const page1 = await k.request('/v1/work-items?type=story&limit=2');
  assert.equal(page1.body.items.length, 2);
  const page2 = await k.request(`/v1/work-items?type=story&limit=2&cursor=${page1.body.next_cursor}`);
  assert.equal(page2.body.items[0].id, 'ST-311');
  const found = await k.request('/v1/work-items?q=remind+slot');
  assert.equal(found.body.items[0].id, 'ST-313');
  assert.equal(typeof found.body.items[0].score, 'number');
});

test('approvals: a gate is numbered after its work item, starts with its named approvers, and votes cannot be edited in (K02-10)', async () => {
  const gate = await k.request('/v1/approvals', { method: 'POST', json: { gate: 'design-package', record: 'EP-031' } });
  assert.equal(gate.status, 201);
  assert.equal(gate.body.id, 'DP-031');
  assert.deepEqual(gate.body.route, { from: 'design', to: 'build' });
  assert.deepEqual(gate.body.votes, [{ person: 'lerato-m', vote: null }, { person: 'stevie', vote: null }]);
  problemShape(await k.request('/v1/approvals', { method: 'POST', json: { gate: 'design-package', record: 'EP-031' } }), 409, 'already-exists');
  const vote = await k.request('/v1/approvals/PP-031', { method: 'PATCH', headers: { 'if-match': '"1"' }, json: { votes: [{ person: 'stevie', vote: 'approve' }] } });
  problemShape(vote, 422, 'invalid');
  assert.match(vote.body.detail, /K05/);
  problemShape(await k.request('/v1/approvals/PP-031', { method: 'PATCH', headers: { 'if-match': '"1"' }, json: { status: 'approved' } }), 422, 'invalid');
  // Without the approve permission the attempt is refused before anything else (K03-8).
  problemShape(await k.request('/v1/approvals/PP-031', { method: 'PATCH', as: 'priya-s', headers: { 'if-match': '"1"' }, json: { status: 'approved' } }), 403, 'forbidden');
  const text = await k.request('/v1/approvals/PP-031', { method: 'PATCH', headers: { 'if-match': '"1"' }, json: { body: 'Ready for review.' } });
  assert.equal(text.status, 200);
  const listed = await k.request('/v1/approvals?gate=product-package');
  assert.deepEqual(listed.body.items.map((i) => i.id), ['PP-031']);
});

test('the Commons: posts go in their channel\'s folder, replies stay in their channel, and Security\'s channel is hidden from others', async () => {
  const post = await k.request('/v1/commons/channels/epic-EP-031/posts', { method: 'POST', as: 'priya-s', json: { kind: 'question', body: 'Do held slots show as full?', mentions: ['naledi-k'] } });
  assert.equal(post.status, 201);
  assert.match(post.body.id, /^PO-\d+$/);
  assert.match(post.body.path, /^commons\/channels\/epic-EP-031\/\d{4}-\d{2}-\d{2}-\d{4}-question\.md$/);
  assert.equal(post.body.author, 'priya-s');
  const reply = await k.request('/v1/commons/channels/epic-EP-031/posts', { method: 'POST', json: { kind: 'decision', body: 'Yes, for ten minutes.', reply_to: post.body.id } });
  assert.notEqual(reply.body.path, post.body.path, 'two posts in one minute get two files');
  const thread = await k.request(`/v1/commons/channels/epic-EP-031/posts?thread=${post.body.id}`);
  assert.deepEqual(thread.body.items.map((i) => i.id), [post.body.id, reply.body.id]);
  // BUG-003: a channel's posts come with what they say.
  assert.deepEqual(thread.body.items.map((i) => i.body.trim()), ['Do held slots show as full?', 'Yes, for ten minutes.']);
  problemShape(await k.request('/v1/commons/channels/studio-build/posts', { method: 'POST', json: { kind: 'advice', body: 'x', reply_to: post.body.id } }), 422, 'invalid');
  problemShape(await k.request('/v1/commons/channels/epic-EP-031/posts', { method: 'POST', json: { kind: 'shout', body: 'x' } }), 422, 'invalid');

  const asPriya = await k.request('/v1/commons/channels', { as: 'priya-s' });
  assert.deepEqual(asPriya.body.items.map((i) => i.id), ['epic-EP-031', 'studio-build']);
  problemShape(await k.request('/v1/commons/channels/security', { as: 'priya-s' }), 404, 'not-found');
  problemShape(await k.request('/v1/commons/channels/security/posts', { as: 'priya-s' }), 404, 'not-found');
  assert.equal((await k.request('/v1/commons/channels/security')).status, 200, 'a member (and Admin) sees it');
});

test('who may do what: signed out is 401, a viewer cannot write, settings and teammate definitions need their permission', async () => {
  problemShape(await k.request('/v1/work-items', { as: null }), 401, 'sign-in-required');
  problemShape(await k.request('/v1/work-items', { method: 'POST', as: 'viewer', json: { type: 'idea', product: 'delivery', title: 'x' } }), 403, 'forbidden');
  problemShape(await k.request('/v1/settings', { as: 'priya-s' }), 403, 'forbidden');
  problemShape(await k.request('/v1/teammates', { method: 'POST', as: 'priya-s', json: { name: 'Nia' } }), 403, 'forbidden');
  assert.equal((await k.request('/v1/teammates', { as: 'viewer' })).status, 200);
  // The contract and the problem types need no sign-in.
  assert.equal((await k.request('/v1/openapi.yaml', { as: null })).status, 200);
  const problems = await k.request('/v1/problems', { as: null });
  assert.ok(problems.body.items.some((p) => p.code === 'stale-revision' && p.status === 409));
});

test('settings are YAML records with revisions, Admin only; teammates are YAML definitions with a stage', async () => {
  const list = await k.request('/v1/settings');
  assert.deepEqual(list.body.items.map((i) => i.name).sort(), ['access', 'auth', 'factory', 'integrations.bitbucket', 'models', 'quality-gates']);
  const models = await k.request('/v1/settings/models');
  assert.equal(models.body.provider, '[PLACEHOLDER]');
  assert.equal('body' in models.body, false);
  const changed = await k.request('/v1/settings/models', { method: 'PATCH', headers: { 'if-match': models.headers.get('etag') }, json: { ...models.body, budgets: { factory_daily: 80 } } });
  assert.equal(changed.status, 200);
  assert.equal(changed.body.budgets.factory_daily, 80);
  assert.equal(changed.body.budgets.currency, 'USD', 'merged, not replaced');
  problemShape(await k.request('/v1/settings/models', { method: 'PATCH', headers: { 'if-match': '"2"' }, json: { body: 'x' } }), 422, 'invalid');
  const yaml = await k.request('/v1/settings/models', { headers: { accept: 'text/markdown' } });
  assert.match(yaml.type, /^application\/yaml/);

  const hired = await k.request('/v1/teammates', { method: 'POST', json: { name: 'Nia', job_title: 'Release teammate', studio: 'ops' } });
  assert.equal(hired.status, 201);
  assert.equal(hired.body.id, 'nia');
  assert.equal(hired.body.stage, 'draft');
  assert.equal(hired.body.path, 'settings/teammates/nia.yaml');
  problemShape(await k.request('/v1/teammates/nia', { method: 'PATCH', headers: { 'if-match': '"1"' }, json: { stage: 'hired' } }), 422, 'invalid');
  const active = await k.request('/v1/teammates?stage=active');
  assert.equal(active.body.total, 9, 'the nine named teammates of the design are active (K04.8)');
});

test('errors are problem documents: unknown route 404, wrong method 405 with Allow, bad JSON 400, a form 415', async () => {
  problemShape(await k.request('/v1/nothing-here'), 404, 'not-found');
  problemShape(await k.request('/v1/work-items/ST-999'), 404, 'not-found');
  problemShape(await k.request('/v1/work-items/PP-031'), 404, 'not-found'); // a gate, not a work item
  const wrong = await k.request('/v1/work-items/ST-311', { method: 'DELETE' });
  problemShape(wrong, 405, 'method-not-allowed');
  assert.equal(wrong.headers.get('allow'), 'GET, PATCH');
  problemShape(await k.request('/v1/work-items', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{nope' }), 400, 'bad-request');
  problemShape(await k.request('/v1/work-items', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'type=idea' }), 415, 'unsupported-media-type');
  problemShape(await k.request('/v1/search'), 400, 'bad-request');
});

test('test script 5: the event stream filters by work item, and a reconnect with Last-Event-ID gets the missed event once', async () => {
  const stream = await openStream(k.base, '/v1/events?work_item=EP-031');
  assert.equal(stream.status, 200);
  assert.match(stream.type, /^text\/event-stream/);
  // A change outside EP-031 is filtered out; one to a story of EP-031 comes through.
  const idea = await k.request('/v1/work-items/ID-081');
  await k.request('/v1/work-items/ID-081', { method: 'PATCH', headers: { 'if-match': idea.headers.get('etag') }, json: { status: 'in-progress' } });
  const st = await k.request('/v1/work-items/ST-310');
  await k.request('/v1/work-items/ST-310', { method: 'PATCH', headers: { 'if-match': st.headers.get('etag') }, json: { status: 'in-progress' } });
  const [first] = await stream.next(1);
  assert.equal(first.event, 'record.updated');
  assert.equal(first.data.record, 'ST-310');
  assert.equal(first.data.epic, 'EP-031');
  assert.equal(first.data.source, 'api');
  stream.close();

  // While disconnected, ST-310 changes again; the reconnect replays it, then the stream goes on live.
  const st2 = await k.request('/v1/work-items/ST-310');
  await k.request('/v1/work-items/ST-310', { method: 'PATCH', headers: { 'if-match': st2.headers.get('etag') }, json: { status: 'done' } });
  const again = await openStream(k.base, '/v1/events?work_item=EP-031', { headers: { 'last-event-id': first.id } });
  const [missed] = await again.next(1);
  assert.equal(missed.data.revision, first.data.revision + 1);
  const ep = await k.request('/v1/work-items/EP-031');
  await k.request('/v1/work-items/EP-031', { method: 'PATCH', headers: { 'if-match': ep.headers.get('etag') }, json: { cost: { spent: 5 } } });
  const got = await again.next(3, 600);
  assert.equal(got.length, 2, 'the missed event once, then the live one');
  assert.equal(got[1].data.record, 'EP-031');
  assert.ok(got[0].id < got[1].id);
  again.close();
});

test('a hand edit reaches a listening client as an event with source: file', async () => {
  const stream = await openStream(k.base, '/v1/events?product=delivery');
  const story = (await k.request('/v1/work-items/ST-311')).body;
  const full = path.join(k.root, story.path);
  await fs.writeFile(full, (await fs.readFile(full, 'utf8')).replace(/^title: .*$/m, 'title: Pick a slot when paying'));
  const [event] = await stream.next(1, 1500);
  assert.equal(event?.data.source, 'file');
  assert.equal(event.data.record, 'ST-311');
  stream.close();
  await eventually(() => assert.equal(k.kombuisco.index.get('ST-311').title, 'Pick a slot when paying'));
});

test('runs: POST answers 202 with the queued run; the run file ends done with its steps; unknown kinds are refused', async () => {
  const started = await k.request('/v1/runs', { method: 'POST', json: { kind: 'index-check' } });
  assert.equal(started.status, 202);
  assert.equal(started.body.status, 'queued');
  assert.equal(started.headers.get('location'), `/v1/runs/${started.body.id}`);
  await k.kombuisco.runs.settled();
  const done = await k.request(`/v1/runs/${started.body.id}`);
  assert.equal(done.body.status, 'done');
  assert.deepEqual(done.body.steps.map((s) => s.name), ['scan', 'compare']);
  assert.equal(done.body.result.matches, true, 'the live index is what the files say');
  problemShape(await k.request('/v1/runs', { method: 'POST', json: { kind: 'deploy-everything' } }), 422, 'invalid');
  const runs = await k.request('/v1/runs');
  assert.equal(runs.body.items[0].id, started.body.id, 'newest first');
});

test('the index can be thrown away and built again from the files with nothing lost (Admin only)', async () => {
  const before = (await k.request('/v1/index')).body;
  problemShape(await k.request('/v1/index/rebuild', { method: 'POST', as: 'priya-s' }), 403, 'forbidden');
  const rebuilt = await k.request('/v1/index/rebuild', { method: 'POST' });
  assert.equal(rebuilt.status, 200);
  assert.equal(rebuilt.body.records, before.records);
  assert.deepEqual(rebuilt.body.types, before.types);
  assert.equal((await k.request('/v1/work-items/ST-313')).status, 200);
});
