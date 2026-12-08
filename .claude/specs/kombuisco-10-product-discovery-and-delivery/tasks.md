---
type: Task List
title: 'Kombuis K10: Product Studio, discovery and delivery: tasks'
description: The task list and test script for K10, feedback, ideas, the public ideas portal, prioritisation, roadmap, releases, the epic page, UX and the product gate.
tags: [kombuisco, specs, kombuisco-10-product-discovery-and-delivery]
---

# Kombuis K10: Product Studio, discovery and delivery: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Feedback records and inbox: sources, importance, status, filters with counts. _R1.1, R1.3_
- [ ] 2. Highlight a passage and link it to an idea, epic or story. _R1.2_
- [ ] 3. Ideas: votes, RICE scorecard, status, next step. _R2.1, R2.2_
- [ ] 4. Merge duplicates (both vote sets and feedback links kept); promote to an epic (link kept, subscribers notified). _R2.3, R2.4_
- [ ] 5. Public ideas portal route, no session, rate-limited votes and comments, public fields only. _R3.1, R3.4, R3.5_
- [ ] 6. Portal branding from product settings; public, private and submit-only modes. _R3.3_
- [ ] 7. Portal pages restyled to the Kombuis design, content from the store; sample-name scan passes. _R3.2_
- [ ] 8. Prioritisation: drivers as columns, "Why first", drag to override with a reason, compare two. _R4_
- [ ] 9. Roadmap: Now, Next, Later; timeline; strategy view; initiative swimlanes; drag to re-plan; read-only share. _R5_
- [ ] 10. Releases: capacity meter, over-capacity message, scope moves with warning. _R6_
- [ ] 11. Epic page: PRD, stories, UX, risks, traceability chain, Commons thread, teammates drafting. _R7.1, R7.3 to R7.5_
- [ ] 12. Definition-of-ready panel with six checks and reasons. _R7.2_
- [ ] 13. UX: flows, prototypes with pins and device sizes, design-system proposals, accessibility and research. _R9_
- [ ] 14. Product package gate using the K05 card, with evidence; handover to Design shown. _R10_
- [ ] 15. Root `npm test` green; `npm run test:e2e` covers the portal; stop for the owner's review.

**Test script.** Submit an idea on the public portal with no sign-in: it lands in the feedback inbox as feedback. Vote twice from the same client: the second vote is refused. Score two ideas by RICE; merge a duplicate and see both vote counts. Prioritise an epic, see "Why first" with the formula. Build an epic's readiness: the six checks show pass or fail with reasons. Approve the product gate: Design's teammates start intake.
