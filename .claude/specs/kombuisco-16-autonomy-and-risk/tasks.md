---
type: Task List
title: 'KombuisCo K16 — Autonomy, shadow mode and the risk analyzer: tasks'
description: The task list and test script for KombuisCo K16, shadow mode and the per-action risk analyzer.
tags: [kombuisco, specs, kombuisco-16-autonomy-and-risk]
---

# KombuisCo K16 — Autonomy, shadow mode and the risk analyzer: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Shadow approver posts verdicts without approving (test). _R1.1_
- [ ] 2. Verdict comparison over a configured period, shown to the gate owner. _R1.2_
- [ ] 3. Promotion by the gate owner only, recorded; never for go-live (test). _R1.3_
- [ ] 4. Deterministic rule set for Low, Medium, High and Unknown. _R2.1_
- [ ] 5. Model used only for Medium; cannot lower High or Unknown (test). _R2.1_
- [ ] 6. High and Unknown wait for confirmation; refusal stops the run. _R2.2_
- [ ] 7. Ratings and confirmations in the audit log. _R2.3_
- [ ] 8. Rule set as versioned config. _R3.2_
- [ ] 9. Root `npm test` green; summary; stop for the owner's review. _All_

## Test script

1. A High-rated tool call waits for confirmation; refusing it stops the run with the reason.
2. A shadow approver's verdict appears on the gate; the gate stays open until a person approves.
3. Promotion is refused for the go-live gate.
