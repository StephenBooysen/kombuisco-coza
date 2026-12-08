// K05: the approval gates. The script in .claude/specs/kombuisco-05-approvals-and-gates/tasks.md is the first four tests;
// the rest are the refusals, the delegation, and the inbox.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startKombuisCo } from './helpers.js';
import { approvalBlockers, enoughApprovals, gateState, assignedApproverOf, activeDelegations, upstreamOf } from '../../src/kombuisco/approvals/rules.js';

let k;
const audited = [];
const FAR = { from_date: '2000-01-01', to_date: '2999-12-31' };

before(async () => {
  k = await startKombuisCo({ audit: (entry) => audited.push(entry) });
});
after(async () => {
  await k?.stop();
});

const vote = (id, as, json, etag) => k.request(`/v1/approvals/${id}/votes`, { method: 'POST', as, json, headers: etag ? { 'if-match': etag } : {} });
const revOf = async (path) => (await k.request(path)).headers.get('etag');
const gateFor = (gate, record) => k.request('/v1/approvals', { method: 'POST', json: { gate, record } });

test('test script 1: a design package with an unaccepted ADR: Approve is refused, and the gate says why (R3.1)', async () => {
  const dp = await gateFor('design-package', 'EP-031');
  assert.equal(dp.status, 201);
  assert.equal(dp.body.id, 'DP-031');
  const before = audited.length;
  const refused = await vote('DP-031', 'stevie', { vote: 'approve' }, await revOf('/v1/approvals/DP-031'));
  assert.equal(refused.status, 409, JSON.stringify(refused.body));
  assert.equal(refused.body.type, '/v1/problems/approval-blocked');
  assert.equal(refused.body.detail, "Can't approve until ADR-020 is accepted");
  assert.ok(audited.slice(before).some((e) => e.action === 'approval.refused' && e.gate === 'DP-031'), 'the refusal is audited');

  const view = await k.request('/v1/approvals/DP-031');
  assert.equal(view.body.state, 'blocked');
  assert.deepEqual(view.body.blocked_by, ["Can't approve until ADR-020 is accepted"]);

  // Once the ADR is accepted the same approval goes through.
  const adr = await k.request('/v1/artifacts/ADR-020');
  const accepted = await k.request('/v1/artifacts/ADR-020', { method: 'PATCH', headers: { 'if-match': adr.headers.get('etag') }, json: { status: 'accepted' } });
  assert.equal(accepted.status, 200);
  const ok = await vote('DP-031', 'stevie', { vote: 'approve' }, await revOf('/v1/approvals/DP-031'));
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
  assert.equal(ok.body.status, 'approved');
  assert.equal(ok.body.state, undefined, 'the gate record itself; the view adds the state');
  assert.equal((await k.request('/v1/approvals/DP-031')).body.state, 'approved');
});

test('test script 2: a send-back with no reason is refused; with one, it is posted to the record\'s thread and the work item is sent back (R3.2)', async () => {
  const bp = await gateFor('build-package', 'EP-031');
  assert.equal(bp.status, 201);
  const etag = await revOf('/v1/approvals/BP-031');
  const noReason = await vote('BP-031', 'stevie', { vote: 'send-back', reason: '   ' }, etag);
  assert.equal(noReason.status, 422);
  assert.match(noReason.body.detail, /reason/);
  const sent = await vote('BP-031', 'lerato-m', { vote: 'send-back', reason: 'The build needs the hold timeout tested.' }, etag);
  assert.equal(sent.status, 200, JSON.stringify(sent.body));
  assert.equal(sent.body.status, 'sent-back');
  const thread = await k.request('/v1/commons/channels/epic-EP-031/posts?q=hold%20timeout');
  const post = thread.body.items.find((p) => p.send_back === true);
  assert.ok(post, 'the reason is a post in the thread, marked send_back');
  assert.equal(post.kind, 'decision');
  assert.deepEqual(post.notify, ['stevie'], 'the requester (who opened the gate) is told, by name');
  assert.equal((await k.request('/v1/work-items/EP-031')).body.status, 'sent-back');
  assert.equal((await vote('BP-031', 'stevie', { vote: 'approve' }, await revOf('/v1/approvals/BP-031'))).status, 422, 'a sent-back gate takes no more votes');
  // Put the epic back so the other tests see it as it was.
  await k.request('/v1/work-items/EP-031', { method: 'PATCH', headers: { 'if-match': await revOf('/v1/work-items/EP-031') }, json: { status: 'in-progress' } });
});

test('test script 3: an agent asks to approve or to merge: refused before anything else, and the refusal is in the audit log', async () => {
  const before = audited.length;
  const res = await vote('PP-031', 'teammate:bo', { vote: 'approve' }, await revOf('/v1/approvals/PP-031'));
  assert.equal(res.status, 403);
  assert.equal(res.body.type, '/v1/problems/forbidden');
  assert.ok(audited.slice(before).some((e) => e.action === 'access.refused' && e.actor === 'bo' && e.actor_kind === 'teammate' && e.permission === 'approve'));
  assert.equal((await k.request('/v1/approvals/PP-031')).body.status, 'waiting-for-approval', 'nothing changed');
});

test('test script 4: a go-live with one approver waits for the second; the assigned approver is one of the two (R6.1)', async () => {
  const gl = await gateFor('go-live', 'EP-031');
  assert.equal(gl.status, 201);
  assert.equal(gl.body.id, 'GL-031');
  const one = await vote('GL-031', 'stevie', { vote: 'approve' }, await revOf('/v1/approvals/GL-031'));
  assert.equal(one.status, 200);
  assert.equal(one.body.status, 'waiting-for-approval', 'one approver is not enough');
  assert.equal((await k.request('/v1/approvals/GL-031')).body.state, 'review');
  const two = await vote('GL-031', 'lerato-m', { vote: 'approve' }, await revOf('/v1/approvals/GL-031'));
  assert.equal(two.status, 200);
  assert.equal(two.body.status, 'approved', 'two approvers, one of them the assigned approver (lerato-m, the first named)');
});

test('the rules: two approvers for go-live must include the assigned one; blockers name each failing check and upstream record', () => {
  const gate = { gate: 'go-live', votes: [{ person: 'stevie', vote: 'approve' }, { person: 'thabo-n', vote: 'approve' }] };
  assert.equal(enoughApprovals(gate, 'lerato-m'), false, 'two people, but not the assigned approver');
  assert.equal(enoughApprovals({ ...gate, votes: [...gate.votes, { person: 'lerato-m', vote: 'approve' }] }, 'lerato-m'), true);
  assert.equal(enoughApprovals({ gate: 'product-package', votes: [{ person: 'stevie', vote: 'approve' }] }, 'lerato-m'), true, 'one named approver for other gates');
  assert.deepEqual(approvalBlockers({ checks: [{ name: 'PRD complete', must_pass: true, passed: false }, { name: 'Optional', must_pass: false, passed: false }] }), ['Can\'t approve until "PRD complete" passes']);
  const dp = { gate: 'design-package', epic: 'EP-031' };
  const adrs = [{ id: 'ADR-020', kind: 'adr', epic: 'EP-031', status: 'proposed' }, { id: 'ADR-021', kind: 'adr', epic: 'EP-999', status: 'proposed' }, { id: 'TC-1', kind: 'test-case', epic: 'EP-031', status: 'draft' }];
  assert.deepEqual(upstreamOf(dp, adrs), [{ id: 'ADR-020', status: 'proposed' }], 'only the ADRs of its epic, and only for a design package');
  assert.equal(upstreamOf({ gate: 'build-package', epic: 'EP-031' }, adrs).length, 0);
  assert.equal(gateState({ status: 'waiting-for-approval' }, ['x']), 'blocked');
  assert.equal(gateState({ status: 'waiting-for-approval' }, []), 'review');
  assert.equal(assignedApproverOf({ approvers: ['priya-s', 'stevie'] }), 'priya-s');
  assert.equal(assignedApproverOf({ approvers: ['priya-s'], assigned_approver: 'stevie' }), 'stevie');
  assert.equal(activeDelegations([{ from: 'stevie', delegate: 'thabo-n', from_date: '2026-12-01', to_date: '2026-12-10' }], '2026-12-11').length, 0, 'a delegation ends on its last day');
});

test('a person who is not named on the gate is refused, and so is a named approver without the Approver role', async () => {
  const before = audited.length;
  const notNamed = await vote('PP-031', 'thabo-n', { vote: 'approve' }, await revOf('/v1/approvals/PP-031'));
  assert.equal(notNamed.status, 403, 'thabo-n is an Approver, but not named on PP-031 and not handed a vote on it');
  assert.ok(audited.slice(before).some((e) => e.action === 'approval.refused' && e.gate === 'PP-031'));
  const noRole = await vote('PP-031', 'priya-s', { vote: 'approve' }, await revOf('/v1/approvals/PP-031'));
  assert.equal(noRole.status, 403, 'priya-s cannot approve at all');
});

test('delegation (R4): an Approver hands their vote to another Approver for dates; the vote names both; a delegate outside the dates is refused', async () => {
  const bad = await k.request('/v1/delegations', { method: 'POST', as: 'stevie', json: { delegate: 'priya-s', ...FAR } });
  assert.equal(bad.status, 422, 'priya-s is not an Approver');
  const self = await k.request('/v1/delegations', { method: 'POST', as: 'stevie', json: { delegate: 'stevie', ...FAR } });
  assert.equal(self.status, 422);
  const reversed = await k.request('/v1/delegations', { method: 'POST', as: 'stevie', json: { delegate: 'thabo-n', from_date: '2030-01-02', to_date: '2030-01-01' } });
  assert.equal(reversed.status, 422);
  const made = await k.request('/v1/delegations', { method: 'POST', as: 'stevie', json: { delegate: 'thabo-n', ...FAR, reason: 'On leave' } });
  assert.equal(made.status, 201, JSON.stringify(made.body));
  assert.match(made.body.path, /^approvals\/delegations\/DEL-\d+\.md$/);
  assert.equal(made.body.from, 'stevie');

  const bp = await k.request('/v1/approvals/BP-031');
  assert.equal(bp.body.state, 'sent-back', 'BP-031 was sent back earlier');
  const pp = await vote('PP-031', 'thabo-n', { vote: 'approve' }, await revOf('/v1/approvals/PP-031'));
  assert.equal(pp.status, 200, 'thabo-n votes for stevie, who is still to vote on PP-031');
  const stevieVote = pp.body.votes.find((v) => v.person === 'stevie');
  assert.equal(stevieVote.vote, 'approve');
  assert.equal(stevieVote.by, 'thabo-n');
  assert.equal(stevieVote.delegate, true);

  const expired = await k.request('/v1/delegations', { method: 'POST', as: 'stevie', json: { delegate: 'thabo-n', from_date: '2000-01-01', to_date: '2000-01-02' } });
  assert.equal(expired.status, 201, 'a past delegation can be recorded');
  const active = await k.request('/v1/delegations?active=true');
  assert.ok(active.body.items.some((d) => d.id === made.body.id), 'the live one is listed as active');
  assert.ok(!active.body.items.some((d) => d.id === expired.body.id), 'the past one is not');
  assert.equal((await k.request(`/v1/delegations/${made.body.id}`)).body.delegate, 'thabo-n');
});

test('the inbox (R7): mine, oldest first, with the wait, what blocks it, the votes and cost (not yet kept)', async () => {
  const mine = await k.request('/v1/approvals?mine=true', { as: 'lerato-m' });
  assert.equal(mine.status, 200);
  const times = mine.body.items.map((i) => Date.parse(i.requested_at));
  assert.deepEqual(times, [...times].sort((a, b) => a - b), 'oldest first');
  for (const row of mine.body.items) {
    assert.ok('wait_hours' in row && 'blocked_by' in row && 'votes' in row && 'target_hours' in row);
    assert.equal(row.cost_usd, null, 'cost is not in the factory\'s records yet');
    assert.equal(row.status, 'waiting-for-approval');
  }
  const overdue = await k.request('/v1/approvals?over_target=true');
  assert.ok(overdue.body.items.every((i) => i.wait_hours > i.target_hours));
  assert.equal((await k.request('/v1/approvals?mine=true', { as: 'viewer' })).body.total, 0);
});

test('D11: Jeff Jefferson is the Security Lead and an Approver from the seed; he sees the security channel and votes; Sable keeps its role and cannot approve', async () => {
  const access = await k.request('/v1/settings/access');
  assert.deepEqual(access.body.people['jeff-jefferson'], ['Security Lead', 'Approver']);
  assert.equal(access.body.security_lead, 'jeff-jefferson');
  assert.equal((await k.request('/v1/commons/channels/security', { as: 'jeff-jefferson' })).status, 200, 'the Security Lead sees the restricted channel');

  const epic = await k.request('/v1/work-items', { method: 'POST', json: { type: 'epic', title: 'Security review of the slot holds', product: 'delivery', approvers: ['jeff-jefferson'] } });
  assert.equal(epic.status, 201, JSON.stringify(epic.body));
  assert.deepEqual(epic.body.approvers, ['jeff-jefferson']);
  const gate = await gateFor('product-package', epic.body.id);
  assert.equal(gate.status, 201, JSON.stringify(gate.body));
  const jeff = await vote(gate.body.id, 'jeff-jefferson', { vote: 'approve' }, await revOf(`/v1/approvals/${gate.body.id}`));
  assert.equal(jeff.status, 200, JSON.stringify(jeff.body));
  assert.equal(jeff.body.status, 'approved');

  const sableVote = await vote(gate.body.id, 'teammate:sable', { vote: 'approve' }, await revOf(`/v1/approvals/${gate.body.id}`));
  assert.equal(sableVote.status, 403, 'a teammate never approves, whatever its role');
});
