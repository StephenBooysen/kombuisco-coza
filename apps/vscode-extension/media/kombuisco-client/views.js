// From the Factory API's records to the data the K01 components take (`public/kombuisco/components/`), so the Chrome side
// panel, the extension pages and the VS Code webviews draw the same record the same way (R4.3). Pure functions, no
// DOM and no fetch: tested in Node.

export const GATE_LABEL = Object.freeze({ 'product-package': 'Product package', 'design-package': 'Design package', 'build-package': 'Build package', 'go-live': 'Go-live' });
const STUDIO = { product: 'Product studio', design: 'Design studio', build: 'Build studio', ops: 'Ops studio', production: 'Production' };
const TYPE_ICON = { idea: 'idea', epic: 'epic', feature: 'feature', story: 'story', task: 'task', defect: 'defect', product: 'product' };

/** A teammate's model as the badge names it: its definition gives { default, escalate_to }; an older one a name (BUG-003). */
export const modelOf = (model) => (typeof model === 'string' ? model : model?.default ?? '');

const hours = (h) => (h == null ? '' : h < 1 ? 'under an hour' : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} days`);

/**
 * The state `<kr-approval-gate>` shows for a gate: approved or sent back once decided, blocked while something stops
 * it, otherwise review.
 */
export function gateState(gate) {
  if (gate.status === 'approved') return 'approved';
  if (gate.status === 'sent-back') return 'sent-back';
  return (gate.blocked_by ?? []).length ? 'blocked' : 'review';
}

/**
 * `<kr-approval-gate>`'s data for a gate from `GET /v1/approvals/{id}` (or an inbox row).
 * @param {object} gate
 * @param {object} [o]
 * @param {string} [o.me]        the signed-in person's id, to mark "Your vote"
 * @param {Function} [o.nameOf]  a person or teammate id to a display name
 * @param {Function} [o.hrefOf]  a record id to a link
 */
export function gateView(gate, { me, nameOf = (id) => id, hrefOf = () => null } = {}) {
  const blockers = gate.blocked_by ?? [];
  return {
    id: gate.id,
    gate: GATE_LABEL[gate.gate] ?? gate.gate,
    route: gate.route ?? null,
    status: gate.status,
    title: gate.title ?? gate.id,
    requested: [gate.requested_by ? `Requested by ${nameOf(gate.requested_by)}` : '', gate.wait_hours != null ? `waiting ${hours(gate.wait_hours)}` : ''].filter(Boolean).join(' · '),
    contents: (gate.contents ?? []).map((c) => ({
      label: c.count != null ? `${c.count} ${c.ref}` : c.label ?? c.ref, href: c.ref && /^[A-Z]{2,4}-\d+$/.test(c.ref) ? hrefOf(c.ref) : null, status: c.status ?? null,
    })),
    checks: (gate.checks ?? []).map((c) => ({ name: c.name, passed: Boolean(c.passed), mustPass: Boolean(c.must_pass), reason: c.reason ?? '' })),
    approvers: (gate.votes ?? []).map((v) => ({
      name: nameOf(v.person), role: v.delegate ? `delegate of ${nameOf(v.person)}` : 'Approver',
      vote: v.vote === 'approve' ? 'approved' : v.vote === 'send-back' ? 'sent-back' : null, at: v.at ? String(v.at).slice(0, 16).replace('T', ' ') : null, you: v.person === me,
    })),
    blockedReason: blockers.length ? `Can't approve yet: ${blockers.join('; ')}.` : '',
    next: gate.route ? { studio: STUDIO[gate.route.to] ?? gate.route.to, teammates: (gate.next_teammates ?? []).map((t) => ({ name: nameOf(t) })) } : null,
    thread: gate.record ?? null,
    sentBackTo: gate.route ? STUDIO[gate.route.from] ?? gate.route.from : null,
    reason: gate.sent_back_reason ?? '',
  };
}

/** `<kr-record-card>`'s data for a work item or product. */
export function recordView(item, { nameOf = (id) => id, href = null, needsYou = false } = {}) {
  const meta = [item.product, item.epic && item.epic !== item.id ? item.epic : null, item.story].filter(Boolean).join(' · ');
  return {
    id: item.id,
    type: item.type,
    typeIcon: TYPE_ICON[item.type] ?? 'document',
    status: item.status ?? 'draft',
    title: item.title ?? item.id,
    href,
    meta,
    owner: item.owner ? { name: nameOf(item.owner) } : item.assignee ? { name: nameOf(item.assignee) } : null,
    approvers: (item.approvers ?? []).map((p) => ({ name: nameOf(p) })),
    teammates: (item.teammates ?? []).map((t) => ({ name: nameOf(t) })),
    cost: item.cost?.spent != null ? { spent: item.cost.spent } : null,
    needsYou,
  };
}

/** `<kr-commons-post>`'s data for a post. `teammates` maps a teammate id to its definition. */
export function postView(post, { teammates = {}, nameOf = (id) => id } = {}) {
  const t = post.author_kind === 'teammate' || teammates[post.author] ? teammates[post.author] : null;
  const author = t
    ? { kind: 'teammate', name: t.name ?? post.author, job: t.job_title ?? '', model: modelOf(t.model), owner: t.owner ? nameOf(t.owner) : '', ground: t.avatar?.ground, hair: t.avatar?.hair }
    : { kind: 'person', name: nameOf(post.author), role: '' };
  return {
    type: post.kind ?? 'working-on',
    author,
    time: post.created_at ? String(post.created_at).slice(0, 16).replace('T', ' ') : '',
    body: post.body ?? '',
    record: post.record ? { id: post.record } : null,
  };
}

/** `<kr-run-card>`'s data for a run from `GET /v1/runs/{id}`. */
export function runView(run, { teammates = {} } = {}) {
  const steps = Array.isArray(run.steps) ? run.steps : Object.entries(run.steps ?? {}).map(([name, s]) => ({ name, ...(s ?? {}) }));
  const t = run.teammate ? teammates[run.teammate] : null;
  return {
    id: run.id,
    // The card's states are queued and in-progress; a finished run is in-progress with every station done.
    status: run.status === 'queued' ? 'queued' : 'in-progress',
    at: run.status === 'done' ? 'Done' : run.status === 'failed' ? 'Failed' : null,
    title: run.title ?? `${run.kind}${run.record ? ` · ${run.record}` : ''}`,
    lastTool: steps.length ? steps[steps.length - 1].name : null,
    stations: Math.max(steps.length, 1),
    done: steps.length,
    failed: run.status === 'failed',
    teammate: t ? { name: t.name, ground: t.avatar?.ground, hair: t.avatar?.hair } : run.teammate ? { name: run.teammate } : null,
    model: modelOf(t?.model) || modelOf(run.model) || null,
    cost: run.cost_usd ?? run.cost ?? null,
  };
}

/** `<kr-kanban>`'s data for the roadmap: epics in columns by the studio they are in. */
export function roadmapView(epics, { hrefOf = () => null } = {}) {
  const order = ['product', 'design', 'build', 'ops', 'done'];
  const studioOf = (e) => (e.status === 'done' ? 'done' : order.includes(e.studio) ? e.studio : 'product');
  return {
    columns: order.map((id) => ({
      id,
      name: id === 'done' ? 'Live' : STUDIO[id],
      cards: epics.filter((e) => studioOf(e) === id).map((e) => ({
        id: e.id, title: e.title ?? e.id, href: hrefOf(e.id), meta: [e.product, e.gate ? GATE_LABEL[e.gate] ?? e.gate : null].filter(Boolean).join(' · '), status: e.status,
      })),
    })),
  };
}

/** A teammate's row for the teammates page: what `<kr-teammate-chip>` takes, plus its stage and owner. */
export function teammateView(t, { nameOf = (id) => id } = {}) {
  // The chip's state words are Working, Waiting and Idle; the stage (draft, paused …) is shown beside it.
  const state = { onboarding: 'waiting', evaluation: 'waiting' }[t.stage] ?? 'idle';
  return { id: t.id, name: t.name ?? t.id, job: t.job_title ?? '', model: modelOf(t.model), state, stage: t.stage ?? 'draft', owner: t.owner ? nameOf(t.owner) : '', ground: t.avatar?.ground, hair: t.avatar?.hair };
}
