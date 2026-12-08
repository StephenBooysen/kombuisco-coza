---
type: Design
title: 'KombuisCo K11 — Ops Studio: design'
description: How the release, the go-live gate, canary rollback, incidents and feedback routing are built on the existing Infrastructure and Operations apps.
tags: [kombuisco, specs, kombuisco-11-ops-studio]
---

# KombuisCo K11 — Ops Studio: design

> **Status: spec written 2026-12-05.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Release and go-live

```mermaid
flowchart LR
  BP[Build package approved] --> RC[Release candidate]
  RC --> PV[Preview tested]
  PV --> GL{Go-live gate: two approvers, one assigned}
  GL -- approved --> CAN[Canary 5 percent]
  CAN --> H{Live health OK?}
  H -- yes --> FULL[Full rollout]
  H -- no --> RB[Automatic rollback, reason on the release]
```

The gate is a K05 record. The canary and rollback use the existing deployer through Infrastructure, which refuses any other change
to production (invariant I10, `CLAUDE.md`).

## Incident and runbook

An incident record links alerts, evidence and likely causes (computed by the SRE teammate and marked as its proposals). A runbook step
is a proposed action with the commander's approval field; the step runs only when that approval exists.

## Routing

Routing is a rule: an incident becomes a defect on the Build item it points to, and an SLO breach becomes a signal on the Product board.
The routed record carries the source's id, so the trace (Phase 16f) shows the path.
