---
type: Design
title: 'KombuisCo K18 — Later features, ranks 7 to 12: design'
description: The shape each later feature takes and the existing services it reuses, to be detailed when scheduled.
tags: [kombuisco, specs, kombuisco-18-later-features]
---

# KombuisCo K18 — Later features, ranks 7 to 12: design

> **Status: spec written 2026-12-05, not scheduled.** Requirements in `requirements.md`; tasks in `tasks.md`.

Each feature reuses services that already exist in the design, so none needs a new platform service.

| Feature | Reuses | New thing |
| --- | --- | --- |
| Blueprints (R1) | Delivery flow (K05 gates), settings folder | A versioned blueprint file per product |
| Worktrees (R2) | Agent Orchestrator, Sandbox Runners (K10) | Task-graph replanning rules |
| Benchmarks (R3) | Registry evaluation suites (K04), Observability | A comparison report record |
| Codebase wiki (R4) | A new per-repo page set (the Knowledge app that once held a wiki was removed) | A per-repo page set and a question box |
| Outside agents (R5) | Model Gateway, Policy checks (K16) | A harness adapter per outside agent |
| Readiness score (R6) | The Factory's readiness checks | A score record per repository |

## Scheduling

The owner decides the order. Each feature gets its own spec folder (`.claude/specs/kombuisco-18a-…`) before it is built, and the
roadmap entry is split at that point.
