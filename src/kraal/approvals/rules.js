// The approval rules (K05, R1 to R6). Pure functions over the index and the access settings, so the routes and the
// tests use the same rules. Who may approve is decided here and in the route's permission check (approve): a teammate
// never holds approve, so it is refused before any of this runs (D10).

/** The gate states (R2.3). `waiting-for-approval` is stored as it is today; the other states are the same words. */
export const GATE_STATES = Object.freeze(['review', 'blocked', 'approved', 'sent-back']);

/** A go-live gate needs this many distinct approvers, one of them the item's assigned approver (R6.1). */
export const GO_LIVE_APPROVERS = 2;

/** Whether `person` holds `role` in access.yaml (R1.1: every approver holds the Approver role). */
export function holdsRole(access, person, role) {
  const roles = access?.people?.[person];
  return Array.isArray(roles) && roles.includes(role);
}

/** Delegations that are in force on `day` (YYYY-MM-DD), for the person whose approvals they move (R4.1). */
export function activeDelegations(delegations, day) {
  return delegations.filter((d) => d.from_date <= day && day <= d.to_date);
}

/**
 * What stops an approval now, in words (R3.1). `upstream` is the accepted state each upstream record needs: the ADRs
 * of the work item's epic for a design package (the rule the design names). Returns a list of strings; empty means
 * the approval may go ahead.
 */
export function approvalBlockers(gate, { upstream = [] } = {}) {
  const blockers = [];
  for (const check of gate.checks ?? []) {
    if (check.must_pass && !check.passed) blockers.push(`Can't approve until "${check.name}" passes`);
  }
  for (const up of upstream) {
    if (up.status !== 'accepted') blockers.push(`Can't approve until ${up.id} is accepted`);
  }
  return blockers;
}

/** The upstream records a gate waits for, from the artifacts of the gate's epic. Only design packages wait for ADRs. */
export function upstreamOf(gate, artifacts) {
  if (gate.gate !== 'design-package') return [];
  return artifacts
    .filter((a) => a.kind === 'adr' && a.epic === gate.epic)
    .map((a) => ({ id: a.id, status: a.status }));
}

/** The approve votes a gate has, one per distinct person (a delegate's vote counts for the person it stands for). */
export function approvingPeople(gate) {
  return [...new Set((gate.votes ?? []).filter((v) => v.vote === 'approve').map((v) => v.person))];
}

/**
 * Whether a gate is approved by the votes it has (R6.1). A go-live gate needs GO_LIVE_APPROVERS distinct people and the
 * item's assigned approver among them; the other gates need one approving vote from a named approver.
 */
export function enoughApprovals(gate, assignedApprover) {
  const people = approvingPeople(gate);
  if (gate.gate !== 'go-live') return people.length >= 1;
  return people.length >= GO_LIVE_APPROVERS && (!assignedApprover || people.includes(assignedApprover));
}

/** The state a gate is in, for the inbox and the gate view (R2.3). */
export function gateState(gate, blockers = []) {
  if (gate.status === 'approved') return 'approved';
  if (gate.status === 'sent-back') return 'sent-back';
  return blockers.length ? 'blocked' : 'review';
}

/** The assigned approver of a work item: its named one, else the first approver it names (R1.1). */
export const assignedApproverOf = (item) => item.assigned_approver ?? (Array.isArray(item.approvers) ? item.approvers[0] : null) ?? null;
