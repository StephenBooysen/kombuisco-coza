---
type: Task List
title: 'KombuisCo K15 — Live previews and agent-driven app QA: tasks'
description: The task list and test script for KombuisCo K15, previews at the build gate and agent-driven QA on the running app.
tags: [kombuisco, specs, kombuisco-15-previews-and-qa]
---

# KombuisCo K15 — Live previews and agent-driven app QA: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Preview per PR from Infrastructure; destroyed on merge or close (test). _R1.1_
- [ ] 2. Preview link on the build gate beside the evidence pack. _R1.2_
- [ ] 3. QA steps generated from acceptance criteria and stored as records. _R2.1_
- [ ] 4. QA runs in a sandbox with egress to the in-scope preview host only (test). _R4.1_
- [ ] 5. Results attached as evidence with statuses and screenshots. _R2.2_
- [ ] 6. Failed steps routed to the coding teammate as repairs (K14). _R2.3_
- [ ] 7. UX prototype comparison against the running screens. _R3_
- [ ] 8. Step, time and cost limits; stop with reason. _R4.2_
- [ ] 9. Root `npm test` green; summary; stop for the owner's review. _All_

## Test script

1. Open a PR's preview from the build gate.
2. A QA run attaches its step results to the PR.
3. Merge the PR: the preview is destroyed.
