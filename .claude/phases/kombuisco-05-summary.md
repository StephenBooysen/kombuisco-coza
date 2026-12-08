---
type: Phase Summary
title: 'KombuisCo K05: Approvals, gates and assigned approvers, summary'
description: 'The summary of KombuisCo K05: the four gates and their votes, the approval rules (named approvers, must-pass checks and upstream ADRs, send-backs with a reason on the thread, go-live with two approvers), delegation, the inbox, people-only merge, and the removal of the L3 auto-merge. What is built, what is not, the decisions, and the tests.'
tags: [kombuisco, phases, kombuisco-05-approvals-and-gates]
---

# KombuisCo K05: Approvals, gates and assigned approvers, summary

> **Built 2026-12-06, verified by the owner on 2026-12-07.** The `<kr-approval-gate>` wiring and the inbox screen were built in the clients in K07. Spec: `.claude/specs/kombuisco-05-approvals-and-gates/`. Roadmap:
> `.claude/specs/kombuisco-roadmap.md` K05. K04 was verified by the owner on 2026-12-06.

## What was built

The gate record (`products/<p>/gates/<id>.md`) and its creation already came from K02. K05 adds the votes, the rules that
decide them, delegation, the inbox, and the removal of auto-merge.

- **The votes** (`src/kombuisco/approvals/routes.js`, `POST /v1/approvals/{id}/votes`). A vote is `approve` or `send-back`.
  - Only a person named on the gate, or one whose delegation is in force, may vote. The person must hold the Approver
    role in `settings/access.yaml`, and the route needs the `approve` permission, which teammates never hold. Every
    refusal is audited with its reason (R1.3, R5.1).
  - An approval is refused, with the reasons in words, while a must-pass check has not passed or an upstream record is
    not accepted. The refusal is `approval-blocked` (409), audited as `approval.refused`. For a design package the
    upstream records are the ADRs of the gate's epic, so the refusal reads "Can't approve until ADR-020 is accepted"
    (R3.1).
  - A send-back needs a reason (422 without one). Its reason is posted to the work item's channel as a `decision` post
    with `send_back: true`, and the requester is notified by name. The work item's status becomes `sent-back` (R3.2).
  - A go-live gate needs two distinct approvers, one of whom is the item's assigned approver. Other gates need one
    approving vote (R6.1).
- **The gate states** (R2.3). `GET /v1/approvals/{id}` adds `state` and `blocked_by` to the record. The states are:
  - `review`: waiting for a vote.
  - `blocked`: waiting, with something in `blocked_by`.
  - `approved`.
  - `sent-back`.

  The stored status is unchanged (`waiting-for-approval`, `approved`, `sent-back`); `state` is derived.
- **Named approvers** (`src/kombuisco/api/routes.js`, `approversOf`). A work item's `approvers` must each hold the Approver
  role. They default to the parent epic's approvers. `assigned_approver`, when given, must be one of them (K05.1, R1.1).
- **Delegation** (`POST /v1/delegations`, `GET /v1/delegations`, `GET /v1/delegations/{id}`). An Approver names another
  Approver and a range of dates. The delegate votes for the delegator while the range is in force, and the vote records
  both names (`person` is the delegator, `by` and `delegate` name the delegate). Delegation is refused to teammates and
  to people without the Approver role (R4).
- **The inbox** (`GET /v1/approvals`). `mine=true` lists the gates waiting for the caller, or for a delegator, oldest
  first. `over_target=true` lists the gates waiting longer than their target hours. Each row carries `wait_hours`,
  `target_hours`, `blocked_by`, `votes`, `state` and `cost_usd` (R7).
- **People merge** (K05.6). The factory's L3 autonomy no longer auto-merges (`src/apps/factory/src/services/humans/autonomy.js`).
  The merge gate is `human` at every level. The tests that expected an L3 merge now expect delivery for a person to merge.

## Decisions made while building

- **K05-1 Delegations are records, not settings.** The spec puts them in `settings/access.yaml`. A person cannot write that
  file (it is Admin only), so each delegation is `approvals/delegations/DEL-n.md`. The effect is the same, and it is
  listed and audited like any record.
- **K05-2 The gate states keep the stored words.** `waiting-for-approval` stays the stored status, and `review` and
  `blocked` are derived from it. No migration of existing gates was needed.
- **K05-3 Blockers are checked on approval, not on send-back.** A send-back is always allowed when its reason is given,
  so a reviewer can send back a gate that is blocked.
- **K05-4 Upstream means ADRs of the epic, for design packages only.** That is the one upstream rule the design names.
  Build and go-live gates have no upstream rule yet.
- **K05-5 A blocked refusal is a 409 `approval-blocked`,** not a 403. The approver is allowed to vote; the gate is not
  ready. A refusal for not being named, or for lacking the role, stays a 403.
- **K05-6 The go-live assigned approver** is `assigned_approver`, else the first approver the item names.
- **K05-7 Cost is not in the factory's records yet,** so the inbox returns `cost_usd: null`. It is a field, not a
  number, so the screen can show it when the cost is recorded.

## Tests

`test/kombuisco/approvals.test.js` (8 tests): the four test script steps (an unaccepted ADR blocks and then clears; a
send-back with no reason is refused and one with a reason is posted to the thread; an agent is refused and audited; a
go-live waits for a second approver), the rules (two approvers, blockers in words, upstream only for design packages,
delegations by date), the refusals (not named, no Approver role), delegation (recorded, a vote names both, delegation
is listed as active), and the inbox (oldest first, the row fields).

`test/kombuisco/contract.test.js` covers each new operation's success, its 401, 404, 428 and 409 documentation.

`node --test --test-force-exit test/kombuisco/*.test.js`: 95 pass.

Factory (`npm run test:apps`): 907 pass. Two tests changed their expectation for the L3 change (`test/redteam.test.js`
RT7 and `test/services/humans/humans.test.js`), and the bench expectation in `test/services/bench/bench.test.js`
(`delivered`, not `merged`).

`npm run test:host`: 541 of 542 pass. The one failure is `test/strategy.test.js` step 3, which predates K04.

## Not built yet, and what is open

1. **The inbox screen** (`Approvals.html`, K05.7): the API is built; the studio filters, saved views, and the Board view
   are not.
2. **`<kr-approval-gate>` wired to the record** (K05.3, task 10): the states and reasons are in the API. The component is
   not yet wired to them, and the Approve button's disabled state is not yet on the screen.
3. **Work items without approvers.** Only items created under an epic inherit approvers. A top-level idea or defect has
   none, so nobody can approve it until one is named. R1.1 ("every work item names its approvers") is not enforced for
   those yet.
4. **The Security Lead** is Jeff Jefferson (D11): Security Lead and Approver in the seed. Covered by a test.
5. **The delegate's votes are visible,** and the event log shows them. The Approvals inbox does not yet show them
   separately.
6. **Cost** (K05-7).
