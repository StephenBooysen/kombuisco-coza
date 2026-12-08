---
type: Task List
title: 'KombuisCo K14 — Verify and repair before human review: tasks'
description: The task list and test script for KombuisCo K14, the critic, self-review and CI watch.
tags: [kombuisco, specs, kombuisco-14-verify-and-repair]
---

# KombuisCo K14 — Verify and repair before human review: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Critic scoring with the 0.6 threshold, configurable. _R1.1, R1.2_
- [ ] 2. Three tries then escalation with the reason. _R1.3_
- [ ] 3. Self-review by the code reviewer before a PR is opened. _R2_
- [ ] 4. CI watch with bounded fixes. _R3.1_
- [ ] 5. Deterministic test-weakening refusal on every repair diff (tests for each pattern). _R3.2_
- [ ] 6. Repairs as stations with cost; failed repairs not counted. _R4_
- [ ] 7. Root `npm test` green; summary; stop for the owner's review. _All_

## Test script

1. A run failing its own tests is repaired up to three times, then escalated with a reason.
2. A repair that deletes an assertion is refused, and the refusal is in the run and the audit log.
3. A PR opened after a clean self-review shows the review result on the evidence pack.
