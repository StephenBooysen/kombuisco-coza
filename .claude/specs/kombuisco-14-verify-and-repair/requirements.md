---
type: Requirements
title: 'KombuisCo K14 — Verify and repair before human review: requirements'
description: The requirements for the critic, self-review before a person, and the post-PR CI watch that repairs failures and may never weaken tests.
tags: [kombuisco, specs, kombuisco-14-verify-and-repair]
---

# KombuisCo K14 — Verify and repair before human review: requirements

> **Status: spec written 2026-12-05, not started.** Roadmap item K14, rank 3 of the first release. Sources:
> `../../steering/kombuisco-security-and-gaps.md` (rank 3, "Verify and repair before human review"); `../../steering/kombuisco-architecture.md` (Agent Orchestrator).

Goal: fewer packages reach a person broken. The factory checks its own work, repairs it within limits, and escalates with a reason.

## R1 — Critic

1. A CRITIC SHALL score each run for likely success.
2. A RUN BELOW THE THRESHOLD (0.6 as proposed) SHALL be sent back to its coding teammate, for at most three tries.
3. AFTER three tries the run SHALL escalate to a person with the reason.

## R2 — Self-review

1. BEFORE a pull request reaches a person, the code reviewer teammate SHALL review it, and its findings SHALL be fixed or answered.

## R3 — CI watch

1. AFTER a pull request is opened, the CI watch SHALL make bounded fixes to failing checks.
2. THE CI watch SHALL NOT weaken, skip, delete or edit the expected result of a test. A change that does so SHALL be refused.

## R4 — Visibility

1. EACH repair SHALL show as a station on the run stepper, with its own model and cost.
2. A REPAIR THAT FAILS its own checks SHALL NOT be counted as a repair.
