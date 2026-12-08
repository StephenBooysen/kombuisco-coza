---
type: Design
title: 'KombuisCo K05 — Approvals, gates and assigned approvers: design'
description: How a gate record, its checks and votes, and the approval rules are stored and enforced by the API.
tags: [kombuisco, specs, kombuisco-05-approvals-and-gates]
---

# KombuisCo K05 — Approvals, gates and assigned approvers: design

> **Status: built 2026-12-06, waiting for the owner's review.** Two decisions changed from the design: delegations are records under `approvals/delegations/` (not `settings/access.yaml`, K05-1), and the gate states keep the stored words (K05-2). See the phase summary. Requirements in `requirements.md`; tasks in `tasks.md`.

## Gate record

```yaml
# gates/PP-042.md
id: PP-042
type: gate
gate: product-package          # product-package | design-package | build-package | go-live
record: EP-042
route: { from: product, to: design }
requested_by: priya.naidoo
requested_at: 2026-12-03T09:00:00Z
target_hours: 24
approvers: [priya.naidoo, stevie.booysen]   # named on the work item, copied here
checks:
  - { name: Every story has acceptance criteria, must_pass: true, passed: true, reason: 8 of 8 stories }
votes:
  - { person: priya.naidoo, vote: approve, at: 2026-12-04T16:42:00Z }
  - { person: stevie.booysen, vote: null }
next_teammates: [rafa, mira]
```

## Decision path

```mermaid
flowchart TD
  A[Approve request] --> B{Caller named approver?}
  B -- no --> R1[Refuse: not an approver]
  B -- yes --> C{Caller is a person?}
  C -- no --> R2[Refuse: teammates never approve]
  C -- yes --> D{Must-pass checks and upstream records OK?}
  D -- no --> R3[Refuse with reason shown]
  D -- yes --> E{Go-live gate?}
  E -- yes --> F{Two approvers, one assigned?}
  F -- no --> R4[Wait for second approver]
  F -- yes --> OK[Record vote; hand over]
  E -- no --> OK
```

Every refusal is written to the audit log with the actor and the reason. The rule that a teammate can never approve sits in the
API, not in the UI, so the extensions cannot bypass it.

## Delegation

A delegation is a record under `settings/access.yaml`: from, to, from date, to date. The API resolves a delegated approval to the
delegate's identity and records both names in the vote.

## Removing auto-merge

The autonomy levels in `src/apps/factory/src/services/humans/autonomy.js` keep L0 to L2 as review levels. L3 auto-merge is removed,
so a merge is always a person's action, which also matches the rule that a Merge button does not exist for teammates.
