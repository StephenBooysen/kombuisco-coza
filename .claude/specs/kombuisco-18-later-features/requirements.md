---
type: Requirements
title: 'KombuisCo K18 — Later features, ranks 7 to 12: requirements'
description: The requirements for the six later features (blueprints, parallel worktrees, benchmarks, codebase wiki, outside agents, readiness score), each to be taken only when scheduled.
tags: [kombuisco, specs, kombuisco-18-later-features]
---

# KombuisCo K18 — Later features, ranks 7 to 12: requirements

> **Status: spec written 2026-12-05, not scheduled.** Roadmap item K18. The design orders them after ranks 1 to 6 (`kombuisco-security-and-gaps.md`, "Release order is fixed"); their own order is still open.
> Sources: `../../steering/kombuisco-security-and-gaps.md` (ranks 7 to 12, "in brief"); `../../steering/kombuisco-architecture.md` (Agent Orchestrator, Model Gateway, Knowledge Engine).
> Each item below needs its own spec before it is built; this file only fixes what it must do.

## R1 — Blueprints as config (rank 7)

1. STAGES, gates, transitions and teammate assignments SHALL be held in versioned files, changed through review.

## R2 — Parallel worktrees with replanning (rank 8)

1. INDEPENDENT tasks SHALL run in isolated Git worktrees. A failure SHALL trigger split, re-scope or replan of the remaining graph, with the change shown to the owner.

## R3 — Benchmarks (rank 9)

1. A CANDIDATE model, skill or setting SHALL be run on the team's own past tasks before a teammate's model is switched. The result SHALL be shown beside the current one.

## R4 — Codebase wiki (rank 10)

1. A GENERATED wiki per repository SHALL stay current with the code, with a question box, and SHALL feed the Senior Engineer teammates.

## R5 — Outside agents as workers (rank 11)

1. A TEAMMATE MAY run on an outside agent (Claude Code or Codex) as its harness, keeping its memory, skills and gates. Every action SHALL still pass the Policy checks.

## R6 — Readiness score (rank 12)

1. EACH repository SHALL be scored on tests, build scripts and docs, so teams see where autonomy will work.
