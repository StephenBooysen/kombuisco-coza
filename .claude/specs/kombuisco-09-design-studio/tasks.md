---
type: Task List
title: 'KombuisCo K09 — Design Studio: tasks'
description: The task list and test script for KombuisCo K09, Design Studio with its ADR block and the design package gate.
tags: [kombuisco, specs, kombuisco-09-design-studio]
---

# KombuisCo K09 — Design Studio: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Design work item from an approved product package; intake checklist. _R1.1_
- [ ] 2. Commons questions with Reply and Ask Product. _R1.2_
- [ ] 3. Business requirements linked to the epic's problem and goals. _R2.1_
- [ ] 4. Solution architecture with options and C4 references. _R2.2_
- [ ] 5. System design and technical requirements records. _R2.3_
- [ ] 6. OpenAPI and AsyncAPI validation on save; contract viewer. _R3_
- [ ] 7. ADRs with statuses. _R4.1_
- [ ] 8. Design gate blocked by unaccepted ADRs, computed by the API (test). _R4.2_
- [ ] 9. NFRs with measures and sources. _R5.1_
- [ ] 10. Threat model request to Security; gaps recorded as findings. _R5.2_
- [ ] 11. Design package gate through K05; hand-off to Build after approval. _R6_
- [ ] 12. Root `npm test` green; summary; stop for the owner's review. _All_

## Test script

1. A design blocked on ADR-020: Approve is disabled and names ADR-020. Accept ADR-020: the gate becomes approvable.
2. Send a design back with no reason: refused. With a reason: the reason is in the design's thread.
3. Save an OpenAPI file with a syntax error: refused with the line in the problem document.
