---
type: Requirements
title: 'Kombuis K20: Later features (ranks 5 to 12): requirements'
description: "The ranked features 5 to 12 from the security and gaps review, not yet scheduled: shadow mode, the risk analyzer, blueprints as config, parallel worktrees, benchmarks, the codebase wiki, outside agents and the agent-readiness score."
tags: [kombuisco, specs, kombuisco-20-later-features]
---

# Kombuis K20: Later features (ranks 5 to 12): requirements

> **Status: spec written 2026-12-08, not scheduled.** Roadmap K20. Source: `../../steering/kombuisco-security-and-gaps.md` ("5 to 12 in brief"). Shadow mode and the risk analyzer are in K18; the rest wait for the owner to schedule them.

Goal: keep the later ideas written down, each with enough shape to schedule it later.

## R1. Blueprints as config

1. STAGES, GATES, TRANSITIONS and teammate assignments SHALL be held in versioned files, so a team changes its flow through review.

## R2. Parallel worktrees with replanning

1. INDEPENDENT TASKS SHALL run in isolated git worktrees. A failure SHALL trigger split, re-scope or replan of the remaining graph.

## R3. Benchmarks

1. A candidate model, skill or setting SHALL run on the team's own past tasks before a teammate's model is switched.

## R4. Codebase wiki

1. A generated wiki per repository SHALL stay current, with a question box, and SHALL feed the senior engineer teammates.

## R5. Outside agents as workers

1. A teammate MAY run on an outside harness (for example Claude Code or Codex) while it keeps its memory, skills and gates.

## R6. Agent-readiness score

1. Each repository SHALL be rated on its tests, build scripts and documentation, so a team sees where autonomy will work.
