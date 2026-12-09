// The approval routes (K05): the inbox, one gate's view, the votes (approve or send back), delegations. The gate is
// created by POST /approvals in api/routes.js. Handlers get the route helpers from registerRoutes.
import { Problem } from '../api/problem.js';
import { readJson, ifMatchOf, etag } from '../api/http.js';
import { invalid } from '../store/errors.js';
import { settingsId } from '../store/identity.js';
import { slug } from '../store/paths.js';
import {
  holdsRole, activeDelegations, approvalBlockers, upstreamOf, enoughApprovals, gateState, assignedApproverOf,
} from './rules.js';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const HOUR = 3600000;

/** The gate kinds: the four handovers (K05), and lean portfolio management's go/no-go on a portfolio epic (K09). */
export const GATE_KINDS = Object.freeze(['product-package', 'design-package', 'build-package', 'go-live', 'go-no-go']);

/**
 * `follow`: what a decided gate of a kind does to its record, instead of the work item following its gate (K09: a
 * go/no-go moves its portfolio epic). `(gateRecord, actor, reason) => Promise`.
 */
export function registerApprovalRoutes(router, { store, index, ids, clock, refuse, audit, helpers, follow = {} }) {
  const { page, listOf, filterOf, entryOf, readOne, oneOf, represent, stampNew, by, stamp, created } = helpers;

  const accessOf = () => index.get(settingsId('access'))?.data ?? {};
  const delegationsOf = () => index.list({ types: ['delegation'] }).map((e) => e.data);
  const artifactsOf = () => index.list({ types: ['artifact'] }).map((e) => ({ id: e.id, kind: e.data.kind, epic: e.data.epic, status: e.data.status }));
  const today = () => clock.iso().slice(0, 10);
  const hoursSince = (iso) => Math.max(0, (Date.parse(clock.iso()) - Date.parse(iso)) / HOUR);

  /** The people whose votes on this gate are still open. */
  const pendingOf = (gate) => (gate.votes ?? []).filter((v) => v.vote == null).map((v) => v.person);

  /** What stops this gate now, in words (R3.1): the must-pass checks and the upstream records it waits for. */
  const blockersOf = (gate, artifacts) => approvalBlockers(gate, { upstream: upstreamOf(gate, artifacts) });

  /**
   * Who a person votes for on this gate: themselves when they are named and still to vote, else the person whose vote
   * a delegation in force today hands them (R4). Returns { person, delegate } or null.
   */
  function voterFor(actor, gate) {
    const pending = pendingOf(gate);
    if (pending.includes(actor.id)) return { person: actor.id, delegate: false };
    const handed = activeDelegations(delegationsOf().filter((d) => d.delegate === actor.id), today()).map((d) => d.from);
    const person = handed.find((p) => pending.includes(p));
    return person ? { person, delegate: true } : null;
  }

  // ---------- the inbox and the gate view (R7) ----------

  router.add('GET', '/approvals', async ({ query, actor }) => {
    const gate = query.get('gate');
    if (gate) oneOf(gate, GATE_KINDS, 'gate');
    const record = query.get('record');
    const mine = query.get('mine') === 'true';
    const overTarget = query.get('over_target') === 'true';
    const artifacts = artifactsOf();
    const handed = mine ? activeDelegations(delegationsOf().filter((d) => d.delegate === actor.id), today()).map((d) => d.from) : [];
    const oldestFirst = (a, b) => String(a.data.requested_at ?? '').localeCompare(String(b.data.requested_at ?? ''));
    const entries = listOf(query, {
      ...filterOf(query, ['gate']),
      where: (e) => (!gate || e.data.gate === gate) && (!record || e.data.record === record)
        && (!mine || (e.data.status === 'waiting-for-approval' && pendingOf(e.data).some((p) => p === actor.id || handed.includes(p))))
        && (!overTarget || (e.data.status === 'waiting-for-approval' && hoursSince(e.data.requested_at) > Number(e.data.target_hours ?? 24))),
      sort: oldestFirst,
    }, oldestFirst);
    return page(query, entries, (e) => {
      const blockers = blockersOf(e.data, artifacts);
      return {
        ...e, id: e.id, gate: e.data.gate, record: e.data.record, title: e.data.title, status: e.data.status,
        state: gateState(e.data, blockers), blocked_by: blockers, requested_at: e.data.requested_at,
        wait_hours: Math.round(hoursSince(e.data.requested_at) * 10) / 10, target_hours: e.data.target_hours ?? 24,
        over_target: hoursSince(e.data.requested_at) > Number(e.data.target_hours ?? 24),
        votes: e.data.votes ?? [], cost_usd: null,
      };
    });
  }, { permission: 'read' });

  router.add('GET', '/approvals/{id}', async ({ req, params }) => {
    const entry = entryOf(params.id, ['gate'], 'approval');
    const res = await readOne(req, entry);
    if (res.body && typeof res.body === 'object') {
      const blockers = blockersOf(res.body, artifactsOf());
      res.body = { ...res.body, state: gateState(res.body, blockers), blocked_by: blockers };
    }
    return res;
  }, { permission: 'read' });

  // ---------- the votes (R1 to R3, R6) ----------

  /**
   * Approve, or send back with a reason. Only a named approver (or a delegate in force) holding the Approver role may
   * vote; every refusal is audited with its reason. A send-back posts its reason to the work item's thread (R3.2).
   */
  router.add('POST', '/approvals/{id}/votes', async ({ req, params, actor, instance }) => {
    const entry = entryOf(params.id, ['gate'], 'approval');
    const input = await readJson(req);
    const vote = oneOf(input.vote, ['approve', 'send-back'], 'vote');
    if (!vote) throw invalid('vote is approve or send-back.', { field: 'vote' });
    return castVote({ entry, actor, vote, reason: typeof input.reason === 'string' ? input.reason.trim() : '', ifMatch: ifMatchOf(req), instance });
  }, { permission: 'approve' });

  /**
   * K09, R6.3: lean portfolio management decides a go/no-go. The same vote as any gate's (go approves, no-go sends back
   * with the reason), by the same rules: a named approver, or a delegate in force, holding the Approver role.
   */
  router.add('POST', '/decisions/{id}/decide', async ({ req, params, actor, instance }) => {
    const entry = entryOf(params.id, ['gate'], 'go/no-go decision');
    if (entry.data.gate !== 'go-no-go') throw new Problem('not-found', `${entry.id} is a ${entry.data.gate} gate, not a go/no-go decision: vote on it with POST /approvals/{id}/votes.`);
    const input = await readJson(req);
    const decision = oneOf(input.decision, ['go', 'no-go'], 'decision');
    if (!decision) throw invalid('decision is go or no-go.', { field: 'decision' });
    const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
    if (decision === 'no-go' && !reason) throw invalid('A no-go needs a reason: it is kept on the epic and posted to its thread.', { field: 'reason' });
    return castVote({ entry, actor, vote: decision === 'go' ? 'approve' : 'send-back', reason, ifMatch: ifMatchOf(req), instance });
  }, { permission: 'approve' });

  /** One vote on a gate (R1 to R3, R6), shared by the votes route and the go/no-go decision. */
  async function castVote({ entry, actor, vote, reason, ifMatch, instance }) {
    if (vote === 'send-back' && !reason) throw invalid('A send-back needs a reason, which is posted to the record\'s thread (R3.2).', { field: 'reason' });
    const target = index.get(String(entry.data.record ?? ''));
    const access = accessOf();
    const at = clock.iso();
    let voted = null;
    const record = await store.update(entry.path, (current) => {
      const gate = current.data;
      const refusedFor = (detail) => {
        audit({ action: 'approval.refused', actor: actor.id, actor_kind: actor.kind, gate: gate.id, vote, reason: detail, path: instance });
        return refuse(actor, 'approve', detail, instance, 'POST');
      };
      if (gate.status !== 'waiting-for-approval') throw invalid(`${gate.id} is ${gate.status}: it takes no more votes.`, { field: 'vote' });
      const voter = voterFor(actor, gate);
      if (!voter) throw refusedFor(`${actor.id} is not named on ${gate.id}, and no delegation in force hands them a vote on it (R1.3).`);
      if (!holdsRole(access, actor.id, 'Approver') || (voter.delegate && !holdsRole(access, voter.person, 'Approver'))) {
        throw refusedFor(`${actor.id} does not hold the Approver role in settings/access.yaml (R4.2).`);
      }
      if (vote === 'approve') {
        const blockers = blockersOf(gate, artifactsOf());
        if (blockers.length) {
          audit({ action: 'approval.refused', actor: actor.id, actor_kind: actor.kind, gate: gate.id, vote, reason: blockers.join('; '), path: instance });
          throw new Problem('approval-blocked', blockers.join('; '));
        }
      }
      const votes = (gate.votes ?? []).map((v) => (v.person === voter.person
        ? { ...v, vote, at, ...(voter.delegate ? { by: actor.id, delegate: true } : {}) }
        : v));
      voted = { vote, person: voter.person, by: actor.id, delegate: voter.delegate, reason };
      if (vote === 'send-back') {
        return { data: { ...gate, votes, status: 'sent-back', sent_back_reason: reason, sent_back_by: actor.id, sent_back_at: at, ...stamp(actor) } };
      }
      const withVotes = { ...gate, votes };
      const approved = enoughApprovals(withVotes, assignedApproverOf(target?.data ?? {}));
      return { data: { ...withVotes, status: approved ? 'approved' : 'waiting-for-approval', ...stamp(actor) } };
    }, { ifMatch, ...by(actor), source: 'api' });

    // A gate whose kind says what its decision does (K09's go/no-go); else the work item follows its gate: approved, or
    // sent back with the reason on its thread.
    const followKind = follow[record.data.gate];
    if (followKind) {
      await followKind(record, actor, reason);
      if (record.data.status === 'sent-back' && target) await postToThread(target, actor, reason, record);
    } else if (target) {
      const followed = { 'sent-back': 'sent-back', approved: 'approved' }[record.data.status];
      if (followed) {
        // The system's own follow-up: it reads the revision it changes, so the store's If-Match check still holds.
        const now = await store.read(target.path);
        await store.update(target.path, (cur) => ({ data: { ...cur.data, status: followed, ...stamp(actor) } }), { ifMatch: String(now.revision), ...by(actor), source: 'api' });
      }
      if (record.data.status === 'sent-back') await postToThread(target, actor, reason, record);
    }
    return { status: 200, body: { ...represent(record), vote: voted }, headers: { ETag: etag(record.revision) } };
  }

  /** A send-back's reason, posted to the work item's channel as a decision with send_back (K04, R2.4). */
  async function postToThread(target, actor, reason, gateRecord) {
    const channelId = `${target.type}-${target.id}`;
    if (!index.get(channelId)) {
      await store.create(`commons/channels/${channelId}/channel.md`, {
        id: channelId, type: 'channel', kind: 'work-item', title: `${target.id} ${target.data.title ?? ''}`.trim(), record: target.id,
        product: target.data.product ?? undefined, restricted: false, ...stampNew(actor),
      }, '', by(actor));
    }
    const id = await ids.next('PO');
    const at = clock.iso();
    const base = `commons/channels/${channelId}/${at.slice(0, 10)}-${at.slice(11, 13)}${at.slice(14, 16)}-decision-${slug(gateRecord.data.gate, 24)}`;
    let rel = `${base}.md`;
    for (let n = 2; index.at(rel) || (await store.readText(rel)) != null; n++) rel = `${base}-${n}.md`;
    await store.create(rel, {
      id, type: 'post', kind: 'decision', channel: channelId, author: actor.id, author_kind: actor.kind, send_back: true,
      title: `Sent back: ${gateRecord.data.gate}`, record: target.id, product: target.data.product ?? undefined,
      mentions: gateRecord.data.requested_by ? [gateRecord.data.requested_by] : undefined,
      notify: gateRecord.data.requested_by && gateRecord.data.requested_by !== actor.id ? [gateRecord.data.requested_by] : undefined,
      created_at: at, created_by: actor.id,
    }, reason, by(actor));
  }

  // ---------- delegation (R4) ----------

  router.add('GET', '/delegations', async ({ query }) => {
    const from = query.get('from');
    const active = query.get('active') === 'true';
    return page(query, listOf(query, {
      types: ['delegation'],
      where: (e) => (!from || e.data.from === from) && (!active || (e.data.from_date <= today() && today() <= e.data.to_date)),
    }));
  }, { permission: 'read' });

  router.add('POST', '/delegations', async ({ req, actor }) => {
    const input = await readJson(req);
    const access = accessOf();
    const delegate = typeof input.delegate === 'string' ? input.delegate : '';
    if (!delegate) throw invalid('delegate is required: the person who votes for you while you are away.', { field: 'delegate' });
    if (delegate === actor.id) throw invalid('A delegate must be someone other than yourself.', { field: 'delegate' });
    if (index.get(delegate)?.type === 'teammate') throw invalid(`${delegate} is a teammate: teammates never approve (D10).`, { field: 'delegate' });
    if (!holdsRole(access, delegate, 'Approver')) throw invalid(`${delegate} does not hold the Approver role (R4.2).`, { field: 'delegate' });
    if (!holdsRole(access, actor.id, 'Approver')) throw invalid('Only an Approver can delegate approvals.', { field: 'delegate' });
    const from = input.from_date;
    const to = input.to_date;
    if (!DAY.test(String(from)) || !DAY.test(String(to))) throw invalid('from_date and to_date are dates, YYYY-MM-DD.', { field: 'from_date' });
    if (from > to) throw invalid('from_date is after to_date.', { field: 'to_date' });
    const id = await ids.next('DEL');
    const record = await store.create(`approvals/delegations/${id}.md`, {
      id, type: 'delegation', from: actor.id, delegate, from_date: from, to_date: to, reason: typeof input.reason === 'string' ? input.reason : undefined,
      ...stampNew(actor),
    }, '', by(actor));
    return created(record, `/v1/delegations/${id}`);
  }, { permission: 'approve' });

  router.add('GET', '/delegations/{id}', async ({ req, params }) => readOne(req, entryOf(params.id, ['delegation'], 'delegation')), { permission: 'read' });
}
