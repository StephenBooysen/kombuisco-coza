---
type: Requirements
title: 'KombuisCo K11 — Ops Studio: requirements'
description: 'The requirements for Ops Studio: platform as code, pipelines and environments, releases and go-live, operations, incidents and feedback routing.'
tags: [kombuisco, specs, kombuisco-11-ops-studio]
---

# KombuisCo K11 — Ops Studio: requirements

> **Status: spec written 2026-12-05, not started.** Roadmap item K11 in `../kombuisco-roadmap.md`. Sources:
> `../../steering/kombuisco-ops-studio.md` (process, functional requirements, go-live approval, feedback loop); `../../steering/design/KOMBUISCO-DESIGN-BRIEF.md`
> §9.6 (screens), §10 (flows 4 and 5). Today Infrastructure (`src/apps/infrastructure/`) and Operations (`src/apps/operations/`) exist (Phases 9a, 22, 23).

Goal: a build package becomes a live release with a rollback that works, and production incidents go back to Build and Product as work.

## R1 — Platform and infrastructure as code

1. INFRASTRUCTURE changes SHALL be shown as a plan diff before they apply.
2. A CHANGE to production SHALL need the go-live gate (R4), never a single approval.

## R2 — Pipelines and environments

1. A PREVIEW environment SHALL exist per pull request and SHALL be destroyed when the pull request merges or closes.
2. PIPELINES SHALL run tests and scans as gates, and SHALL NOT be weakened by a teammate (K14 R3).

## R3 — Releases

1. A RELEASE SHALL hold its evidence, notes, rollout plan and rollback plan.
2. A CANARY rollout SHALL watch live health; a failed canary SHALL roll back automatically and say so on the release.

## R4 — Go-live gate

1. THE go-live gate SHALL need two approvers, one of them the item's assigned approver (K05 R6).
2. THE gate SHALL show the checks, the canary result and the rollback readiness.

## R5 — Operations

1. SLOs SHALL show objectives, attainment, error budget left and status (On track, At risk, Burning fast).
2. ALERTS SHALL go to on-call through Teams and the factory, per the existing Operations alerting (Phase 23).

## R6 — Incidents

1. AN INCIDENT SHALL show its evidence, likely causes and runbook steps.
2. A RUNBOOK STEP SHALL run only after the incident commander approves it.
3. THE post-incident review SHALL be written to Knowledge (Phase 34 R5) and linked.

## R7 — Feedback

1. INCIDENTS AND SLO breaches SHALL route to Build as defects (K10) and to Product as ideas or signals (K08).
2. A ROUTED item SHALL link back to the incident.
