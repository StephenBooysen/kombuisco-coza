---
type: Design
title: 'KombuisCo K14 — Verify and repair before human review: design'
description: How the critic, self-review and CI watch are sequenced in the run, and how the test-weakening refusal is enforced.
tags: [kombuisco, specs, kombuisco-14-verify-and-repair]
---

# KombuisCo K14 — Verify and repair before human review: design

> **Status: spec written 2026-12-05.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Sequence

```mermaid
flowchart LR
  C[Coding run] --> CR{Critic score >= 0.6?}
  CR -- no, tries < 3 --> C
  CR -- no, tries = 3 --> E[Escalate to person with reason]
  CR -- yes --> RV[Self-review by code reviewer]
  RV -- findings --> C
  RV -- clean --> PR[Pull request opened]
  PR --> CI{CI checks pass?}
  CI -- no --> FX[Bounded fix by CI watch]
  FX --> CI
  CI -- yes --> P[Person sees the PR]
```

## Test-weakening refusal

Every repair diff is checked before it is applied: a change inside a test file that removes an assertion, adds `skip`, `only`
removal, or changes an expected value is refused. The check is a deterministic rule set run on the diff, not a model judgement, so
a teammate cannot argue its way past it. The refusal is written to the run and the audit log.

## Cost

Each try's model and cost are written as a station, so the run stepper shows the price of repairs (R4.1).
