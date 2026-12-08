---
type: Requirements
title: 'KombuisCo K10 — Build Studio, the line and the sandboxes: requirements'
description: 'The requirements for Build Studio: technical designs, the line, tasks, runs, pull requests with evidence, testing, defects, the build package gate and Sandbox Runners.'
tags: [kombuisco, specs, kombuisco-10-build-studio]
---

# KombuisCo K10 — Build Studio, the line and the sandboxes: requirements

> **Status: spec written 2026-12-05, not started.** Roadmap item K10 in `../kombuisco-roadmap.md`. Sources:
> `../../steering/kombuisco-build-studio.md` (process, artifacts, functional requirements, teammates); `../../steering/design/KOMBUISCO-DESIGN-BRIEF.md`
> §9.5 (screens) and §10 (flow 3); `../../steering/kombuisco-architecture.md` ("Sandbox Runners"). Today the Factory app (`src/apps/factory/`)
> runs coding stations, pull requests and tests (Phases 7, 16d, 16e).

Goal: a design becomes merged code, built by teammates in sandboxes, reviewed with evidence, and merged only by a person.

## R1 — Technical design and tasks

1. A TECHNICAL DESIGN SHALL be drawn from the approved design package, with the application architecture from the code (Phase 16d).
2. TASKS SHALL be cut from it with clear done criteria, and shown on the line (a board whose empty columns fold to a 42 px strip).

## R2 — Runs

1. A RUN SHALL show its stations (nine, as the Factory defines them) with model and cost under each, and its last tool call.
2. A HANDED task SHALL start a run; a run that is stuck SHALL ask a person.

## R3 — Sandboxes

1. AGENT CODE AND TESTS SHALL run in a Sandbox Runner, one micro-VM per run.
2. A SANDBOX SHALL have no network and no secrets unless its policy grants them. Egress SHALL be granted per run.
3. THE sandbox SHALL be a micro-VM provided by `nooblyjs-accl-infrastructure`, as Heroku's runtime model does. Node.js only for now; Docker support is a later decision (D9).

## R4 — Pull requests

1. EACH PULL REQUEST SHALL show an evidence pack (stories, tests, coverage, cost), the diff (inline or side by side), the AI review,
   the security review and a live preview link where one exists.
2. A PERSON SHALL merge. The Merge button SHALL NOT exist for a teammate.
3. A PULL REQUEST with a Critical security finding SHALL block the build gate and say why (K12).

## R5 — Testing and defects

1. TEST PLANS, CASES, RUNS and DEFECTS SHALL be shown as records traced to the story they test.
2. A DEFECT SHALL link to the requirement and story it breaks (Phase 20).

## R6 — The build package gate

1. THE build package (merged code, test and coverage reports, release candidate) SHALL be approved through K05 by the item's named
   approver, and handed to Ops only after approval.

## R7 — Conflicts and audit

1. CONFLICTS (`C-Conflicts.html`) and audit (`C-Audit.html`) SHALL be shown where D9 and the design decide; the sync conflicts of K06 SHALL be
   reachable from the context card.
