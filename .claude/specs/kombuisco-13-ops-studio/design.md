---
type: Design
title: 'Kombuis K13: Ops Studio: design'
description: The records and folders for platform, releases, incidents and feedback, the rollout watcher, and how the infrastructure accelerator runs on the local VM.
tags: [kombuisco, specs, kombuisco-13-ops-studio]
---

# Kombuis K13: Ops Studio: design

> **Status: spec written 2026-12-08, not started.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Records

| Record | Folder | Notes |
| --- | --- | --- |
| Environment | `operations/infrastructure/environments/<id>.md` | `kind` (preview, test, staging, production), `version`, `drift` |
| Infrastructure change | `operations/infrastructure/changes/<id>.md` | `plan`, `policy`, `cost_month`, `status`, `pull_request` |
| Drift alert | `operations/infrastructure/drift/<id>.md` | `resource`, `decision` (adopt, revert), `decided_by` |
| Release | `operations/releases/<id>.md` | `contents`, `window`, `approvers`, `status`, `rollout` |
| Rollout | `operations/releases/<id>/rollout.md` | `steps`, `health`, `thresholds`, `rolled_back` |
| Incident | `operations/incidents/<id>.md` | `severity`, `commander`, `timeline`, `causes`, `runbook_steps` |
| Runbook step decision | `operations/incidents/<id>/steps/<n>.md` | `step`, `approved_by`, `result` |
| Signal | `operations/feedback/<id>.md` | `kind`, `evidence`, `route`, `work_item`, `duplicate_of` |

## Accelerator on the local VM

Sandbox runners for infrastructure work are provided by `nooblyjs-accl-infrastructure` (the path is set in settings as `ACCL_INFRA_PATH`). For this phase they run on one local VM: a Node.js process with the accelerator's micro-VM runner, started by the factory's sandbox service. The factory talks to it over a local socket. Credentials for each run are short-lived and scoped to that run's environment. Data residency for model providers stays open (D9).

## Rollout watcher

The watcher reads the health metrics for the rollout's current step at a fixed interval and compares them with the thresholds in the rollout record. Passing a threshold calls the rollback action, writes the event, and sets `rolled_back`. The watcher is a teammate's read-only task: it may roll back, which the owner approved as a pre-approved runbook step (OPS-D13). It may not change a threshold.

## Feedback router

The router reads each new signal, proposes a route with its reasons, and creates the work item for the confirmed route. Routes to Product wait for a person. Duplicates are found by evidence fingerprint (the same error signature within a window) and merged.

## Verification

- A rollout test: a health sample above the threshold rolls back once and records it.
- An incident test: a runbook step does not run until a person approves it.
- A drift test: "adopt" and "revert" each record a decision and nothing else changes.
- The sandbox runner is tested through its local socket with a fake runner; no test starts the real VM.
