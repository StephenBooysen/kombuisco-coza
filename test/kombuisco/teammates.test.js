// K04: the Commons (attention rules, threads, send-backs) and the teammate registry (stages, the hire flow, memory,
// skills). The script at the end of .claude/specs/kombuisco-04-commons-and-teammates/tasks.md is steps 1 to 4 below.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startKombuisCo } from './helpers.js';
import { parseSkill, effectiveRules, CORE_SAFETY_RULES } from '../../src/kombuisco/teammates/skills.js';
import { definitionProblems, nextHireStep, mayPost } from '../../src/kombuisco/teammates/rules.js';
import { TEMPLATES } from '../../src/kombuisco/teammates/catalogue.js';
import { NAMED } from '../fixtures/sample-story/kombuisco.js';

let k;
const audited = [];

before(async () => {
  k = await startKombuisCo({ audit: (entry) => audited.push(entry) });
});
after(async () => {
  await k?.stop();
});

const post = (channel, as, json) => k.request(`/v1/commons/channels/${channel}/posts`, { method: 'POST', as, json });

test('test script 1: a question from Bo on an epic notifies Priya only, and a reply threads under it (R3.1, R2.3)', async () => {
  const asked = await post('epic-EP-031', 'teammate:bo', { kind: 'question', body: 'Can a held slot be released by the courier?', mentions: ['priya-s'] });
  assert.equal(asked.status, 201, JSON.stringify(asked.body));
  assert.equal(asked.body.author, 'bo');
  assert.equal(asked.body.author_kind, 'teammate');
  assert.deepEqual(asked.body.notify, ['priya-s'], 'only the person it names');
  assert.equal(asked.body.ai_reply_budget, 6, 'a thread gets its AI reply budget on its first post');
  assert.match(asked.body.path, /^commons\/channels\/epic-EP-031\/.*-question\.md$/, 'it appears in the epic\'s channel');

  const reply = await post('epic-EP-031', 'priya-s', { kind: 'decision', body: 'Yes, for ten minutes.', reply_to: asked.body.id });
  assert.equal(reply.status, 201);
  assert.deepEqual(reply.body.notify, ['bo'], 'the author of the post it replies to, and no one else');
  assert.equal(reply.body.thread, asked.body.id, 'a reply is in the thread of its first post');

  const thread = await k.request(`/v1/commons/channels/epic-EP-031/posts?thread=${asked.body.id}`);
  const inThread = thread.body.items.map((p) => p.id);
  assert.ok(inThread.includes(asked.body.id) && inThread.includes(reply.body.id), 'the question and its reply are one thread');
});

test('test script 2: a teammate in draft tries to post to a live channel: refused and audited (R3.3)', async () => {
  const hired = await k.request('/v1/teammates', { method: 'POST', json: { name: 'Nia', job_title: 'Release teammate', studio: 'ops' } });
  assert.equal(hired.body.stage, 'draft');
  const before = audited.length;
  const res = await post('epic-EP-031', 'teammate:nia', { kind: 'working-on', body: 'Looking at the release notes.' });
  assert.equal(res.status, 403, JSON.stringify(res.body));
  assert.equal(res.body.type, '/v1/problems/forbidden');
  assert.match(res.body.detail, /draft.*cannot post/);
  assert.ok(audited.slice(before).some((e) => e.action === 'access.refused' && e.actor === 'nia'), 'the refusal is in the audit log');
  assert.equal(mayPost('onboarding') && mayPost('active') && !mayPost('paused') && !mayPost('draft') && !mayPost('retired'), true);
});

test('test script 2b: a paused teammate is refused too, and active again it posts', async () => {
  assert.equal((await k.request('/v1/teammates/bo', { method: 'PATCH', headers: { 'if-match': '"1"' }, json: { stage: 'paused' } })).status, 200 , 'paused by its owner');
  const rev = (await k.request('/v1/teammates/bo')).headers.get('etag');
  assert.equal((await post('epic-EP-031', 'teammate:bo', { kind: 'working-on', body: 'Paused.' })).status, 403);
  assert.equal((await k.request('/v1/teammates/bo', { method: 'PATCH', headers: { 'if-match': rev }, json: { stage: 'active' } })).status, 200);
  assert.equal((await post('epic-EP-031', 'teammate:bo', { kind: 'working-on', body: 'Back.' })).status, 201);
});

test('test script 3: the thread\'s AI reply budget runs out: the next teammate reply is refused and audited (R3.2)', async () => {
  const root = await post('epic-EP-031', 'priya-s', { kind: 'question', body: 'Which slot sizes do we sell first?' });
  const replies = [];
  for (let i = 1; i <= 6; i++) {
    const r = await post('epic-EP-031', 'teammate:bo', { kind: 'advice', body: `Reply ${i}.`, reply_to: root.body.id });
    assert.equal(r.status, 201, `reply ${i}: ${JSON.stringify(r.body)}`);
    replies.push(r);
  }
  const before = audited.length;
  const seventh = await post('epic-EP-031', 'teammate:bo', { kind: 'advice', body: 'One more.', reply_to: root.body.id });
  assert.equal(seventh.status, 403);
  assert.equal(seventh.body.type, '/v1/problems/budget-spent');
  assert.ok(audited.slice(before).some((e) => e.action === 'commons.budget_spent' && e.thread === root.body.id && e.used === 6 && e.budget === 6), 'the refusal is in the audit log');
  // A person still replies, and people's replies never count against the budget.
  assert.equal((await post('epic-EP-031', 'priya-s', { kind: 'decision', body: 'Small and medium first.', reply_to: root.body.id })).status, 201);
});

test('send-back: a decision in a work item\'s channel with send_back carries its reason; without a reason it is refused (R2.4)', async () => {
  const noReason = await post('epic-EP-031', 'stevie', { kind: 'decision', body: '   ', send_back: true });
  assert.equal(noReason.status, 422);
  const wrongKind = await post('epic-EP-031', 'stevie', { kind: 'question', body: 'Why?', send_back: true });
  assert.equal(wrongKind.status, 422);
  const sent = await post('epic-EP-031', 'stevie', { kind: 'decision', body: 'Send back: the hold needs a time limit.', send_back: true });
  assert.equal(sent.status, 201);
  assert.equal(sent.body.send_back, true);
  assert.equal(sent.body.kind, 'decision');
});

test('registry: a hired teammate starts in onboarding, records each hire step in order, and is active only after its evaluation passes (R7)', async () => {
  const hired = await k.request('/v1/teammates', { method: 'POST', json: { template: 'contract-designer', name: 'Nora' } });
  assert.equal(hired.status, 201, JSON.stringify(hired.body));
  assert.equal(hired.body.id, 'nora');
  assert.equal(hired.body.stage, 'onboarding');
  assert.deepEqual(hired.body.hire_steps.map((s) => s.step), ['template']);
  assert.equal(hired.body.model.default, 'sonnet', 'the template gives the model');

  const etag = () => k.request('/v1/teammates/nora').then((r) => r.headers.get('etag'));
  // Out of order: activate before evaluate is refused, and nothing is recorded.
  const early = await k.request('/v1/teammates/nora/hire-steps', { method: 'POST', headers: { 'if-match': await etag() }, json: { step: 'activate' } });
  assert.equal(early.status, 422);
  assert.match(early.body.detail, /next hire step is configure/);

  assert.equal((await k.request('/v1/teammates/nora/hire-steps', { method: 'POST', headers: { 'if-match': await etag() }, json: { step: 'configure', set: { job_title: 'Contract designer', owner: 'thabo-n' } } })).status, 200);
  assert.equal((await k.request('/v1/teammates/nora/hire-steps', { method: 'POST', headers: { 'if-match': await etag() }, json: { step: 'configure', set: { stage: 'active' } } })).status, 422, 'configure cannot set the stage');

  const failed = await k.request('/v1/teammates/nora/hire-steps', { method: 'POST', headers: { 'if-match': await etag() }, json: { step: 'evaluate', result: 'failed', score: 0.4, note: 'Missed the contract rules.' } });
  assert.equal(failed.status, 200);
  assert.equal(failed.body.stage, 'evaluation');
  assert.equal(failed.body.evaluation.status, 'failed');
  assert.equal((await k.request('/v1/teammates/nora/hire-steps', { method: 'POST', headers: { 'if-match': await etag() }, json: { step: 'activate' } })).status, 422, 'a failed evaluation does not activate');

  // A stale revision is refused, as on every update.
  assert.equal((await k.request('/v1/teammates/nora/hire-steps', { method: 'POST', headers: { 'if-match': '"1"' }, json: { step: 'evaluate', result: 'passed' } })).status, 409);
  const passed = await k.request('/v1/teammates/nora/hire-steps', { method: 'POST', headers: { 'if-match': await etag() }, json: { step: 'evaluate', result: 'passed', score: 0.92 } });
  assert.equal(passed.status, 200, 'a failed evaluation is retried until it passes');
  assert.equal(passed.body.evaluation.status, 'passed');
  const activated = await k.request('/v1/teammates/nora/hire-steps', { method: 'POST', headers: { 'if-match': await etag() }, json: { step: 'activate' } });
  assert.equal(activated.status, 200, JSON.stringify(activated.body));
  assert.equal(activated.body.stage, 'active');
  assert.deepEqual(activated.body.hire_steps.map((s) => s.step), ['template', 'configure', 'evaluate', 'evaluate', 'activate']);
  assert.equal(activated.body.hire_steps[0].by, 'stevie', 'each step names who did it');
  const again = await k.request('/v1/teammates/nora/hire-steps', { method: 'POST', headers: { 'if-match': await etag() }, json: { step: 'template' } });
  assert.equal(again.status, 422, 'the hire is complete');
});

test('a teammate cannot be active without a named human owner, and an owner is never another teammate (R4.3)', async () => {
  const ownerless = await k.request('/v1/teammates', { method: 'POST', json: { name: 'Olu', template: 'sre-agent' } });
  assert.equal(ownerless.status, 201);
  const bad = await k.request('/v1/teammates/olu', { method: 'PATCH', headers: { 'if-match': '"1"' }, json: { owner: 'bo', stage: 'active' } });
  assert.equal(bad.status, 422);
  assert.match(bad.body.detail, /owner/);
  const notAnOwner = await k.request('/v1/teammates/olu', { method: 'PATCH', headers: { 'if-match': '"1"' }, json: { owner: 'bo' } });
  assert.equal(notAnOwner.status, 422, 'bo is a teammate, so it cannot own another teammate');
});

test('the rules: a definition with a bad stage, a bad owner or a bad budget is named field by field', () => {
  const problems = definitionProblems({ stage: 'hired', owner: 'bo', budget: { daily: -1 }, tools: 'read' }, { owners: (n) => n !== 'bo' });
  assert.deepEqual(problems.map((p) => p.field), ['stage', 'owner', 'tools', 'budget.daily']);
  assert.deepEqual(definitionProblems({ stage: 'active', owner: 'priya-s', evaluation: { status: 'passed' } }), []);
  assert.equal(nextHireStep(['template', 'configure']), 'evaluate');
  assert.equal(nextHireStep(['template', 'configure', 'evaluate', 'activate']), null);
});

test('test script 4: a builder teammate cannot read Security\'s memory; the teammate and its owner can (R5.1)', async () => {
  const note = await k.request('/v1/teammates/sable/memory', { method: 'POST', as: 'stevie', json: { title: 'Threat model lessons', body: 'Check the restricted channel rules first.' } });
  assert.equal(note.status, 201, JSON.stringify(note.body));
  const noteId = note.body.id;
  const builder = await k.request('/v1/teammates/sable/memory', { as: 'teammate:bo' });
  assert.equal(builder.status, 404, 'no sign of it at all');
  assert.equal((await k.request(`/v1/teammates/sable/memory/${noteId}`, { as: 'teammate:bo' })).status, 404);
  assert.equal((await k.request('/v1/teammates/sable/memory', { as: 'priya-s' })).status, 404, 'not the owner');
  assert.equal((await k.request('/v1/teammates/sable/memory', { as: 'teammate:sable' })).status, 200);
  assert.equal((await k.request('/v1/teammates/sable/memory', { as: 'stevie' })).status, 200, 'the owner');
  assert.equal((await k.request(`/v1/teammates/sable/memory/${noteId}`, { as: 'stevie' })).status, 200);
});

test('memory is one markdown file per note, under the teammate\'s memory folder, and a teammate writes its own', async () => {
  const written = await k.request('/v1/teammates/ada/memory', { method: 'POST', as: 'teammate:ada', json: { title: 'Slot holds', body: 'Holds last ten minutes.', source: 'review comment' } });
  assert.equal(written.status, 201);
  assert.match(written.body.path, /^teammates\/ada\/memory\/\d{4}-\d{2}-\d{2}-slot-holds\.md$/);
  const listed = await k.request('/v1/teammates/ada/memory', { as: 'lerato-m' });
  assert.ok(listed.body.items.some((n) => n.id === written.body.id));
  assert.equal((await k.request('/v1/teammates/ada/memory', { as: 'teammate:bo' })).status, 404);
});

test('skills: a SKILL.md has a name and a body; a repository rule can add to the rules but never switch off a core one (R5.2)', () => {
  const skill = parseSkill('---\nname: prd-drafting\ndescription: Use when drafting a PRD.\n---\n\nStep 1: state the problem.\n');
  assert.equal(skill.name, 'prd-drafting');
  assert.equal(skill.description, 'Use when drafting a PRD.');
  assert.match(skill.body, /Step 1/);
  assert.throws(() => parseSkill('---\ndescription: none\n---\nbody'), /needs a name/);

  const core = CORE_SAFETY_RULES.map((r) => r.id);
  assert.throws(() => effectiveRules({ 'no-merge-or-approve': { enabled: false } }), /cannot switch off the core safety rule no-merge-or-approve/);
  assert.throws(() => effectiveRules({ 'no-secrets': { text: '  ' } }), /cannot switch off the core safety rule no-secrets/);
  const rules = effectiveRules({ 'no-merge-or-approve': { text: 'Changed.' }, 'repo-test-first': { text: 'Write the test first.' } });
  assert.deepEqual(rules.map((r) => r.id).slice(0, core.length), core, 'every core rule is still there, in its own words');
  assert.equal(rules.find((r) => r.id === 'no-merge-or-approve').text, CORE_SAFETY_RULES[0].text, 'a core rule keeps its own text');
  assert.equal(rules.find((r) => r.id === 'repo-test-first').core, false);
});

test('the starting set: sixteen templates, four per studio, and the nine named teammates map to them (K04.8, R6)', async () => {
  assert.equal(TEMPLATES.length, 16);
  const perStudio = Object.fromEntries(['product', 'design', 'build', 'ops'].map((s) => [s, TEMPLATES.filter((t) => t.studio === s).length]));
  assert.deepEqual(perStudio, { product: 5, design: 3, build: 4, ops: 4 }, 'Product has the UX Designer as well as its four agents');
  assert.equal(NAMED.length, 9);
  assert.ok(NAMED.every((n) => TEMPLATES.some((t) => t.id === n.template)));
  const readme = await k.request('/v1/teammates/ada');
  assert.equal(readme.body.template, 'product-writer');
  assert.equal(readme.body.stage, 'active');
});
