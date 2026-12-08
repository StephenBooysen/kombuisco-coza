---
type: Requirements
title: 'Kombuis K13: Ops Studio: requirements'
description: Platform and environments on the local infrastructure accelerator, releases and go-live with canary and rollback, operations, incidents, and the production feedback router.
tags: [kombuisco, specs, kombuisco-13-ops-studio]
---

# Kombuis K13: Ops Studio: requirements

> **Status: spec written 2026-12-08, not started.** Roadmap K13. Sources: `../../steering/kombuisco-ops-studio.md`; `../../steering/design/gap.md` §8 (O-01 to O-06); design artboards `O-Platform`, `O-Releases`, `O-Operations`, `O-Incidents`, `O-Feedback`, `GateGoLive`. Decisions G8 (the infrastructure accelerator on a local VM) and G9 (Platform on the rail).

Goal: production changes are planned, approved and watched in the factory, and production problems go back to Build as work with evidence.

## R1. Platform

1. THE platform screen SHALL show the environment catalogue: preview (one per pull request, removed after merge), test, staging and production, each with its version and its drift state.
2. THE infrastructure changes SHALL be listed with their plan, policy result, cost estimate and status. A person SHALL approve a change, and only the pipeline applies it, after the merge (OPS-D2).
3. DRIFT SHALL raise an alert. The alert SHALL offer "Adopt into code" or "Revert", and each choice SHALL be a recorded decision.
4. GOLDEN-PATH templates SHALL be listed with what they provision.
5. Infrastructure SHALL run on the local VM from the infrastructure accelerator (`nooblyjs-accl-infrastructure`). Plans, diagnostics and runbooks SHALL run from sandbox runners with scoped, short-lived credentials (decision G8, 2026-12-08).

## R2. Releases and go-live

1. A RELEASE PLAN SHALL list the release's contents, window, approvers and status.
2. THE go-live gate SHALL use the K05 card: staging results, rollout strategy, change risk, open issues, runbook, and the must-pass checks (the build package approved, staging soak passed, automatic rollback configured, no blocking issues, change window open).
3. A ROLLOUT SHALL show its steps (for example canary 5%, then 25%, then all), the health of each step (error rate, p95 latency) against its thresholds, and the progress.
4. A ROLLOUT SHALL roll back automatically when a threshold is passed, and the rollback SHALL be shown on the release page and in the audit log. A person SHALL be able to stop a rollout.

## R3. Operations

1. SLOs SHALL be shown with their objective, attainment and error budget left, per service.
2. ALERTS SHALL show their severity and their linked runbook. A person SHALL acknowledge an alert.
3. COST SHALL be shown by environment against the month's budget.

## R4. Incidents

1. AN INCIDENT SHALL have a live page with a timeline, a severity, a commander (a person), the services affected, the teammates working on it, and the internal updates.
2. TEAMMATES SHALL gather evidence (logs, traces, the change diff) and suggest ranked likely causes, with the share of evidence for each.
3. A SUGGESTED RUNBOOK SHALL list its steps. A step SHALL run only after a person approves it, and a reversible step SHALL say so.
4. A person SHALL post an update and close the incident. Closing SHALL open the post-incident review and the feedback router's defect for Build.
5. THE incident channel SHALL be restricted (a lock marker, K15).

## R5. Production feedback

1. EVERY production signal (incident, failed deployment, SLO burn, error spike, vulnerability, cost anomaly) SHALL become a work item with its evidence attached.
2. THE feedback router SHALL route each signal to Build (defect or task), Platform (infrastructure change) or Product (idea or feedback). A person SHALL confirm any route to Product.
3. DUPLICATE SIGNALS SHALL merge into one work item with a count and a timeline.
4. THE feedback screen SHALL show each signal's route, the work item it created, and the fix status.

## R6. Measurement

1. DORA's five metrics, SLO attainment and cost per product SHALL be shown in the Metrics screen (built in the Metrics module, which reads the event log).

## R7. Data

1. The Ops records SHALL live in `operations/` and `operations/infrastructure/` (environments, changes, runs, drift, cost, blueprints), releases and deployments under `operations/`, and signals under `operations/feedback/`. Screens read them through the API. The seed creates empty folders only.
