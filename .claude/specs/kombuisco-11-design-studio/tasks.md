---
type: Task List
title: 'Kombuis K11: Design Studio: tasks'
description: The task list and test script for K11, the design work item, requirements, architecture, system design, contracts, ADRs, quality and threats, and the design gate.
tags: [kombuisco, specs, kombuisco-11-design-studio]
---

# Kombuis K11: Design Studio: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. `design/` folder layout in the store; the seed creates empty folders only. _R9_
- [ ] 2. Design work item from an approved product package; intake checklist; questions and Ask Product through the Commons. _R1_
- [ ] 3. Business rules with IDs linked to stories (unlinked flagged); glossary; process diagram (BPMN). _R2_
- [ ] 4. arc42 sections 1 to 12 and the C4 context and container views rendered from Structurizr text; options analysis. _R3_
- [ ] 5. System design per system: components, data model, runtime views; filter by system. _R4_
- [ ] 6. Contracts: OpenAPI and AsyncAPI, diff against the previous version, breaking-change classification. _R5.1_
- [ ] 7. Consumers and acknowledgements; notify consumers into their Commons channels. _R5.2, R5.3_
- [ ] 8. ADR register in MADR; accept, supersede and comment; proposed ADRs block the gate. _R6_
- [ ] 9. Quality scenarios linked to tests; STRIDE threats with mitigations linked to tasks; unmitigated threats flagged. _R7_
- [ ] 10. Design package gate on the K05 card with the six checks and the reviewer's findings; Approve disabled with the reason. _R8_
- [ ] 11. Screens: design work item, business requirements, solution architecture, system design, contracts, decisions, quality and threats. Built on K08 layouts; no hardcoded content. _R1 to R8_
- [ ] 12. Root `npm test` green; stop for the owner's review.

**Test script.** From an approved product package, create a design work item. Propose an ADR: the design gate shows it as a failing check, and Approve is disabled with the reason. Accept it: the check passes. Change a contract in a breaking way without acknowledgements: the gate blocks, and the consumers are listed. Add a threat with no mitigation: it is flagged and blocks.
