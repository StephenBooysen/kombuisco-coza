---
type: Task List
title: 'KombuisCo K13 — Factory Improvement loop: tasks'
description: The task list and test script for KombuisCo K13, the Factory Improvement loop.
tags: [kombuisco, specs, kombuisco-13-improvement-loop]
---

# KombuisCo K13 — Factory Improvement loop: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Rubric scorers defined as versioned config. _R1.2_
- [ ] 2. Sampling at about 25 percent plus all failures. _R1.1_
- [ ] 3. Scores stored on the run file, append-only (test). _R1.3_
- [ ] 4. Batch analysis every few hours; root causes cite trace lines. _R2_
- [ ] 5. Proposal file schema and creation. _R3.1_
- [ ] 6. Approval by the teammate's owner only; teammate identity refused (test). _R3.2_
- [ ] 7. Security teammate proposals refused at creation (test). _R3.3_
- [ ] 8. Apply writes only the named file, with `If-Match` (test: a concurrent edit is not overwritten). _R3.4_
- [ ] 9. Gate outcomes feed the scorer. _R4_
- [ ] 10. Proposals on the teammate profile and in the approvals inbox. _R5_
- [ ] 11. Root `npm test` green; summary; stop for the owner's review. _All_

## Test script

1. A failing run is sampled; a proposal appears with its trace lines.
2. The teammate asks to approve its own proposal: refused. The owner approves: only the named file changes.
3. A proposal naming a Security teammate's file: refused at creation.
