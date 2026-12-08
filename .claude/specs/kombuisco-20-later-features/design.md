---
type: Design
title: 'Kombuis K20: Later features (ranks 5 to 12): design'
description: A short outline of how each later feature would fit the existing architecture, so the owner can schedule them.
tags: [kombuisco, specs, kombuisco-20-later-features]
---

# Kombuis K20: Later features (ranks 5 to 12): design

> **Status: spec written 2026-12-08, not scheduled.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Fit with the architecture

- **Blueprints** are YAML files under `system/config/blueprints/`, loaded by the flow engine (`src/lifecycle/`). A change is a pull request to that folder.
- **Worktrees** use the sandbox runners (K12, K18). The replan step is a teammate's task that rewrites the remaining task records.
- **Benchmarks** replay past tasks as graded runs (K16) under a candidate setting; the result is a proposal, approved by the owner.
- **The wiki** is generated from the repository by a scheduled job and stored under `build/wiki/`.
- **Outside harnesses** sit behind the same teammate token and gates; the teammate's memory and skills are passed in as its context.
- **The readiness score** is a computed record per repository, built from the checks already run in K12 and K18.

## Not scheduled

Nothing here starts until the owner schedules it. Each item gets its own spec folder when it does.
