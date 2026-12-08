---
type: Task List
title: 'KombuisCo K04 — Commons and the teammate registry: tasks'
description: The task list and test script for KombuisCo K04, the Commons board and the teammate registry.
tags: [kombuisco, specs, kombuisco-04-commons-and-teammates]
---

# KombuisCo K04 — Commons and the teammate registry: tasks

> **Status: built 2026-12-06, waiting for the owner's review.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [x] 1. Channel folder layout and the restricted Security channel. _R1_
- [x] 2. Post file schema for the seven types, with tests. _R2.1, R2.2_
- [x] 3. Threads and replies. _R2.3_
- [x] 4. Send-back reason posted to the record's thread. _R2.4_
- [x] 5. Attention rules: named-only notify; reply budget per thread. _R3.1, R3.2_
- [x] 6. Stage check: draft and paused teammates cannot post to live channels. _R3.3_
- [x] 7. Teammate definition schema and loader. _R4.1, R4.2_
- [x] 8. Named owner required for `active`. _R4.3_
- [x] 9. Memory as one file per note; private to teammate and owner. _R5.1_
- [x] 10. Skills as `SKILL.md`; repo rule cannot switch off a core safety rule (test). _R5.2_
- [x] 11. Seed the sixteen catalogue entries and the named-teammate mapping table. _R6_
- [x] 12. Hire flow with recorded steps and the onboarding stage. _R7_
- [~] 13. Root `npm test` green; summary; stop for the owner's review. _All_ — the KombuisCo tests are green (87); the host suite has one failure carried over from before K04 (`test/strategy.test.js` step 3), see the summary.

## Test script

1. A question from Bo on an epic: it appears in the epic's channel, notifies Priya only, and threads under it.
2. A teammate in `draft` tries to post: refused.
3. The thread's AI reply budget runs out: the next teammate reply is refused and the refusal is in the audit log.
4. Security memory is not readable by a builder teammate.
