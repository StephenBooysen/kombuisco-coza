---
type: Task List
title: 'KombuisCo K10 — Build Studio, the line and the sandboxes: tasks'
description: The task list and test script for KombuisCo K10, Build Studio with the line, runs, Sandbox Runners and pull requests.
tags: [kombuisco, specs, kombuisco-10-build-studio]
---

# KombuisCo K10 — Build Studio, the line and the sandboxes: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [x] 1. D9 decided for sandboxes: micro-VM via `nooblyjs-accl-infrastructure`; Node.js only. _Part 0_
- [ ] 2. Technical design from the design package; application architecture from code (Phase 16d, kept). _R1.1_
- [ ] 3. The line with tasks and folding empty columns. _R1.2_
- [ ] 4. Run detail with the stepper and cost. _R2.1_
- [ ] 5. Stuck runs ask a person. _R2.2_
- [ ] 6. Sandbox Runner: one micro-VM per run, removed at the end. _R3.1_
- [ ] 7. Network off by default; egress granted per run and logged (test). _R3.2_
- [ ] 8. Pull request page: evidence pack, diff viewer, AI review, security review, preview link. _R4.1_
- [ ] 9. Merge refused for teammates (test); person merge only. _R4.2_
- [ ] 10. Critical security finding blocks the build gate with the reason. _R4.3_
- [ ] 11. Test plans, cases, runs and defects traced to stories. _R5_
- [ ] 12. Build package gate through K05. _R6_
- [ ] 13. Conflicts and audit screens placed per D9 and reachable from the context card. _R7_
- [ ] 14. Root `npm test` green; summary; stop for the owner's review. _All_

## Test script

1. Hand a task to a coding teammate: the run shows its stations and cost; nothing reaches the network.
2. A PR with an open Critical finding: the build gate says why and Approve is disabled.
3. A teammate asks to merge: refused, and the refusal is in the audit log.
