// K07 (the clients), the factory's side and the shared library:
//   - the Factory API routes the clients need: a work item found by an external key and linked to one (K07.2, R2), the
//     assignee and review filters (K07.6), and the posts addressed to a person across channels (K07.4, R3);
//   - apps/kombuisco-client: notifications (notify.js), the components' data (views.js) and the client calls (actions.js);
//   - R6: both clients call only routes in the contract and hold no secret; their copies of the components and the
//     library match the sources (npm run clients:sync).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startKombuisCo } from './helpers.js';
import { loadContract } from './schema.js';
import { FactoryClient, isCodingTeammate } from '../../apps/kombuisco-client/actions.js';
import { notificationsFor } from '../../apps/kombuisco-client/notify.js';
import { gateView, gateState, recordView, postView, runView, roadmapView, teammateView } from '../../apps/kombuisco-client/views.js';
import { compare as compareCopies } from '../../scripts/sync-clients.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
let k;
const as = (person) => new FactoryClient({ base: k.base, headers: { 'x-test-person': person } });

before(async () => { k = await startKombuisCo(); });
after(async () => { await k?.stop(); });

// ---------- the Factory API ----------

test('R2.1: a work item is found by a Jira key, ignoring case, and by its pull request\'s key', async () => {
  const jira = await k.request('/v1/work-items?external=del-311');
  assert.equal(jira.status, 200);
  assert.deepEqual(jira.body.items.map((i) => i.id), ['ST-311']);
  const pr = await k.request(`/v1/work-items?external=${encodeURIComponent('bitbucket:acme/checkout-web#42')}`);
  assert.deepEqual(pr.body.items.map((i) => i.id), ['TK-118']);
  const none = await k.request('/v1/work-items?external=NOPE-1');
  assert.deepEqual(none.body.items, []);
});

test('R2.2: linking a record adds the key to its external list, at the revision read, once', async () => {
  const client = as('priya-s');
  await client.linkExternal('ST-309', 'tp:1234');
  await client.linkExternal('ST-309', 'TP:1234');
  const st = (await k.request('/v1/work-items/ST-309')).body;
  assert.deepEqual(st.external, ['tp:1234'], 'the same key, in another case, is not added twice');
  assert.equal((await client.findByExternal('tp:1234')).id, 'ST-309');
  const viewer = as('viewer');
  await assert.rejects(viewer.linkExternal('ST-310', 'tp:9'), (err) => err.status === 403, 'a viewer cannot link');
});

test('K07.6: assignee=me and review=me name the caller', async () => {
  const bo = await k.request('/v1/work-items?assignee=bo&type=task');
  assert.deepEqual(bo.body.items.map((i) => i.id).sort(), ['TK-117', 'TK-118']);
  const reviews = await k.request('/v1/work-items?review=me', { as: 'priya-s' });
  assert.deepEqual(reviews.body.items.map((i) => i.id), ['TK-118'], 'TK-118\'s open pull request names Priya');
  const none = await k.request('/v1/work-items?review=me', { as: 'lerato-m' });
  assert.deepEqual(none.body.items, []);
});

test('R3: the posts addressed to a person, across channels, newest first; their own and hidden channels left out', async () => {
  const post = async (channel, json, who = 'priya-s') => (await k.request(`/v1/commons/channels/${channel}/posts`, { method: 'POST', as: who, json })).body;
  const a = await post('epic-EP-031', { kind: 'question', body: 'Hold per basket?', mentions: ['lerato-m'] });
  const own = await post('epic-EP-031', { kind: 'advice', body: 'Note to self', mentions: ['lerato-m'] }, 'lerato-m');
  const hidden = await post('security', { kind: 'blocker', body: 'A finding', mentions: ['lerato-m'] }, 'stevie');
  const reply = await post('epic-EP-031', { kind: 'decision', body: 'Per slot.', reply_to: own.id });
  const res = await k.request('/v1/commons/posts?notify=me', { as: 'lerato-m' });
  assert.equal(res.status, 200);
  const ids = res.body.items.map((p) => p.id);
  assert.ok(ids.includes(a.id), 'a mention');
  assert.ok(ids.includes(reply.id), 'a reply to their post');
  assert.ok(!ids.includes(own.id), 'not their own post');
  assert.ok(!ids.includes(hidden.id), 'not a post in a channel they cannot see');
  assert.ok(ids.indexOf(reply.id) < ids.indexOf(a.id), 'newest first');
  const since = await k.request(`/v1/commons/posts?notify=me&since=${encodeURIComponent(reply.created_at)}`, { as: 'lerato-m' });
  assert.ok(!since.body.items.some((p) => p.id === reply.id), 'since keeps only later posts');
  const blockers = await k.request('/v1/commons/posts?notify=me&kind=blocker', { as: 'lerato-m' });
  assert.deepEqual(blockers.body.items, []);
  const other = await k.request('/v1/commons/posts?notify=lerato-m', { as: 'priya-s' });
  assert.equal(other.status, 404, 'only your own notifications');
  const admin = await k.request('/v1/commons/posts?notify=lerato-m', { as: 'stevie' });
  assert.equal(admin.status, 200, 'an Admin may name anyone');
  const missing = await k.request('/v1/commons/posts', { as: 'lerato-m' });
  assert.equal(missing.status, 400);
});

// ---------- the shared library ----------

test('notifications: the first check is quiet; then each gate and post is told once, never with the post\'s words', () => {
  const inbox = [{ id: 'PP-031', gate: 'product-package', record: 'EP-031', requested_by: 'lerato-m', blocked_by: [] }];
  const first = notificationsFor(null, { inbox, posts: [], at: '2026-12-07T08:00:00Z' });
  assert.deepEqual(first.notifications, []);
  assert.equal(first.needsYou, 1);
  const posts = [
    { id: 'PO-9', kind: 'blocker', author: 'priya-s', record: 'EP-031', body: 'secret words', created_at: '2026-12-07T08:01:00Z' },
    { id: 'PO-8', kind: 'decision', author: 'naledi-k', reply_to: 'PO-2', record: 'EP-031', body: 'more words', created_at: '2026-12-07T08:00:30Z' },
  ];
  const gate = { id: 'DP-031', gate: 'design-package', record: 'EP-031', requested_by: 'rafa', blocked_by: ['ADR-020 is proposed'] };
  const second = notificationsFor(first.state, { inbox: [...inbox, gate], posts });
  assert.deepEqual(second.notifications.map((n) => n.kind), ['approval', 'blocker', 'reply']);
  assert.equal(second.notifications[0].title, 'Design package waits for you');
  assert.match(second.notifications[0].message, /requested by rafa\. Blocked for now\./);
  assert.equal(second.notifications[1].title, 'Blocker on EP-031');
  assert.equal(second.notifications[2].title, 'naledi-k replied on EP-031');
  assert.ok(!JSON.stringify(second.notifications).includes('words'), 'no post body in a notification');
  assert.equal(second.state.postsSince, '2026-12-07T08:01:00Z');
  const third = notificationsFor(second.state, { inbox: [...inbox, gate], posts });
  assert.deepEqual(third.notifications, [], 'told once');
  const back = notificationsFor(notificationsFor(third.state, { inbox, posts: [] }).state, { inbox: [...inbox, gate], posts: [] });
  assert.equal(back.notifications.length, 1, 'a gate that leaves the inbox and comes back is told again');
});

test('views: a gate, a record, a post, a run, the roadmap and a teammate in the components\' shapes', () => {
  const gate = {
    id: 'PP-031', gate: 'product-package', status: 'waiting-for-approval', title: 'Approve the product package', record: 'EP-031', route: { from: 'product', to: 'design' },
    requested_by: 'lerato-m', wait_hours: 3, contents: [{ ref: 'AR-001', status: 'approved' }, { ref: 'stories', count: 4, status: 'ready' }],
    checks: [{ name: 'PRD complete', must_pass: true, passed: true }], votes: [{ person: 'lerato-m', vote: 'approve', at: '2026-12-07T08:00:00Z' }, { person: 'stevie', vote: null }],
    next_teammates: ['rafa'], blocked_by: [],
  };
  const v = gateView(gate, { me: 'stevie', nameOf: (id) => ({ 'lerato-m': 'Lerato M.', rafa: 'Rafa' })[id] ?? id, hrefOf: (id) => `#${id}` });
  assert.equal(v.gate, 'Product package');
  assert.equal(v.requested, 'Requested by Lerato M. · waiting 3 h');
  assert.deepEqual(v.contents.map((c) => c.label), ['AR-001', '4 stories']);
  assert.equal(v.contents[0].href, '#AR-001');
  assert.deepEqual(v.approvers.map((a) => [a.name, a.vote, a.you]), [['Lerato M.', 'approved', false], ['stevie', null, true]]);
  assert.deepEqual(v.checks, [{ name: 'PRD complete', passed: true, mustPass: true, reason: '' }]);
  assert.equal(v.next.studio, 'Design studio');
  assert.equal(gateState(gate), 'review');
  assert.equal(gateState({ ...gate, blocked_by: ['x'] }), 'blocked');
  assert.equal(gateState({ ...gate, status: 'approved' }), 'approved');
  assert.match(gateView({ ...gate, blocked_by: ['ADR-020 is proposed'] }).blockedReason, /ADR-020 is proposed/);

  const r = recordView({ id: 'ST-311', type: 'story', status: 'draft', title: 'Pick a slot', product: 'delivery', epic: 'EP-031', approvers: ['stevie'] });
  assert.equal(r.typeIcon, 'story');
  assert.equal(r.meta, 'delivery · EP-031');
  const p = postView({ kind: 'question', author: 'bo', author_kind: 'teammate', body: 'Held?', created_at: '2026-12-07T10:12:00Z', record: 'EP-031' }, { teammates: { bo: { name: 'Bo', job_title: 'Coding teammate', model: 'sonnet', owner: 'priya-s', avatar: { ground: 'mint', hair: 'crop' } } } });
  assert.equal(p.author.kind, 'teammate');
  assert.equal(p.author.name, 'Bo');
  assert.equal(p.time, '2026-12-07 10:12');
  const run = runView({ id: 'RUN-0001', kind: 'index-check', status: 'done', steps: [{ name: 'compare', status: 'done' }] });
  assert.equal(run.status, 'in-progress');
  assert.equal(run.done, 1);
  const board = roadmapView([{ id: 'EP-031', title: 'Slots', studio: 'product', status: 'waiting-for-approval', gate: 'product-package', product: 'delivery' }]);
  assert.deepEqual(board.columns.map((c) => c.cards.length), [1, 0, 0, 0, 0]);
  assert.equal(board.columns[0].cards[0].meta, 'delivery · Product package');
  const t = teammateView({ id: 'bo', name: 'Bo', stage: 'active', job_title: 'Coding teammate', model: 'sonnet', owner: 'priya-s' });
  assert.equal(t.state, 'idle');
  assert.equal(t.stage, 'active');
  // BUG-003: a teammate's model, as its definition stores it, is { default, escalate_to }; the badge takes the default.
  assert.equal(teammateView({ id: 'ada', name: 'Ada', model: { default: 'sonnet', escalate_to: 'opus' } }).model, 'sonnet');
  assert.equal(postView({ kind: 'advice', author: 'ada', author_kind: 'teammate' }, { teammates: { ada: { name: 'Ada', model: { default: 'haiku' } } } }).author.model, 'haiku');
});

test('actions: only active Build-studio teammates are coding teammates; a teammate cannot vote on a gate (D10)', async () => {
  assert.equal(isCodingTeammate({ stage: 'active', studio: 'build' }), true);
  assert.equal(isCodingTeammate({ stage: 'draft', studio: 'build' }), false);
  assert.equal(isCodingTeammate({ stage: 'active', studio: 'product' }), false);
  const teammate = as('teammate:bo');
  await assert.rejects(teammate.vote('PP-031', 'approve'), (err) => err.status === 403);
  const design = await as('priya-s').technicalDesign({ id: 'TK-120', type: 'task', epic: 'EP-031', story: 'ST-311' });
  assert.equal(design.id, 'AR-002');
});

// ---------- R6: contract routes only, no secret, copies current ----------

/** The client sources that are ours (the copies are checked against their sources below). */
async function clientSources() {
  const out = [];
  const walk = async (dir) => {
    for (const e of await fs.readdir(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (['kombuisco', 'kombuisco-client', 'node_modules', 'icons'].includes(e.name) && dir !== 'apps') continue;
        await walk(rel);
      } else if (/\.(js|mjs|html)$/.test(e.name) && !rel.includes(`${path.sep}scripts${path.sep}`)) out.push(rel);
    }
  };
  for (const dir of ['apps/kombuisco-client', 'apps/chrome-extension', 'apps/vscode-extension']) await walk(dir);
  return out;
}

test('R6.1: every /v1 route either client names is in the OpenAPI contract', async () => {
  const doc = loadContract();
  // A segment matches when either side is a placeholder: the contract's {id}, or a client's ${…} (a generic call
  // such as `/v1/${resource}/${id}`, whose resources the records client test checks one by one).
  const contract = Object.keys(doc.paths).map((p) => p.split('/'));
  const fits = (route) => contract.some((c) => c.length === route.length && c.every((seg, i) => seg === route[i] || /^\{.+\}$/.test(seg) || route[i] === '\u0000'));
  const seen = [];
  for (const file of await clientSources()) {
    const text = await fs.readFile(path.join(ROOT, file), 'utf8');
    for (const m of text.matchAll(/[`'"](\/v1\/[^`'"\s]*)[`'"]/g)) {
      const route = m[1].replace(/[?#].*$/, '').replace(/^\/v1/, '').split('/').map((seg) => (/^(\$\{[^}]*\}|<[^>]+>)$/.test(seg) ? '\u0000' : seg));
      seen.push(`${file}: ${m[1]}`);
      assert.ok(fits(route), `${file} names ${m[1]}, which the contract does not have`);
    }
  }
  assert.ok(seen.length > 20, `the scan found the clients' routes (${seen.length})`);
});

test('R6.2: neither client holds a secret; the Chrome extension sends the session cookie, never a token', async () => {
  for (const file of await clientSources()) {
    const text = await fs.readFile(path.join(ROOT, file), 'utf8');
    assert.doesNotMatch(text, /(sk-ant-|ATATT|ghp_|xox[bp]-)/, `${file} holds what looks like a provider token`);
    assert.doesNotMatch(text, /(token|secret|password|api[_-]?key)\s*[:=]\s*['"][A-Za-z0-9_\-.]{16,}['"]/i, `${file} holds a literal secret`);
    if (file.startsWith('apps/chrome-extension')) assert.doesNotMatch(text, /authorization/i, `${file} sends a token`);
  }
  const shared = await fs.readFile(path.join(ROOT, 'apps/chrome-extension/shared.js'), 'utf8');
  assert.match(shared, /credentials: 'include'/);
});

test('R4.3: the extensions\' copies of the components and the client library match their sources (npm run clients:sync)', async () => {
  const problems = await compareCopies();
  assert.deepEqual(problems, [], problems.map((p) => `${p.copy}/${p.file}: ${p.problem}`).join('\n'));
});
