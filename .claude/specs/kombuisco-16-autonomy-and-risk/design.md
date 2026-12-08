---
type: Design
title: 'KombuisCo K16 — Autonomy, shadow mode and the risk analyzer: design'
description: How shadow verdicts are compared with people's decisions, and how the tool-call risk rules and confirmation work.
tags: [kombuisco, specs, kombuisco-16-autonomy-and-risk]
---

# KombuisCo K16 — Autonomy, shadow mode and the risk analyzer: design

> **Status: spec written 2026-12-05.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Shadow mode

```mermaid
flowchart LR
  G[Gate opens] --> SH[Shadow approver posts verdict]
  G --> HU[Named approver decides]
  SH --> CMP[Compare verdicts over the period]
  HU --> CMP
  CMP -->|agreement above threshold| OWN[Gate owner may promote]
  OWN --> ACT[Promoted: may act on this gate kind only]
```

The comparison is a count of agreements over the configured period, shown on the gate owner's screen. A promotion is a record
under `settings/` with its date and the owner's name.

## Risk rating

Rules come first: a tool call that writes outside the factory folder, runs a shell command, or sends data to a host outside the
scope file is High without asking a model. Calls that match no rule and are not clearly read-only are Unknown and wait. The model
is asked only for Medium, to confirm the rule's reason in one sentence, and cannot lower a High or Unknown.

## Confirmation

A waiting call appears on the run card as "Waiting for you: <tool> on <path or host>" with Approve and Refuse. A refusal stops the
run with that reason on it.
