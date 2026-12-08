---
type: Design
title: 'KombuisCo K13 — Factory Improvement loop: design'
description: How sampling, scoring, batch analysis and proposal files work, and where the approval rule is enforced.
tags: [kombuisco, specs, kombuisco-13-improvement-loop]
---

# KombuisCo K13 — Factory Improvement loop: design

> **Status: spec written 2026-12-05.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Loop

```mermaid
flowchart LR
  R[Runs] --> S[Sample 25 percent plus failures]
  S --> SC[Rubric scorers]
  SC --> B[Batch every few hours]
  B --> RC[Root-cause analysis with trace citations]
  RC --> P[Proposal file]
  P --> H{Teammate's human owner approves?}
  H -- yes --> A[Apply to the named file only]
  H -- no --> X[Closed with reason]
  A --> R
  G[Gate outcomes K05] --> SC
```

## Files

```text
teammates/<id>/proposals/PR-2026-12-05-003.md   # the proposal, evidence, expected effect, risk
runs/2026-12-05/RUN-1287.md                     # scores appended by the scorer
```

Front matter of a proposal: `target` (one file path), `teammate`, `owner`, `status` (proposed, approved, rejected, applied), `evidence`
(run ids and trace lines), `revision`.

## Rules in code

- Applying a proposal requires an approval record whose approver is the teammate's owner (K05 approval path). A teammate identity
  is refused at that check.
- The apply step writes only the `target` path; it is a store write with the proposal's revision as `If-Match`, so a file edited
  since the proposal was written is not overwritten.
- A proposal naming a path under a Security teammate is refused when it is created.
