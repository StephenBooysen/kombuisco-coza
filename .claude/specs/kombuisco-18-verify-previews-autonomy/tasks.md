---
type: Task List
title: 'Kombuis K18: Verify, repair, previews, QA and autonomy: tasks'
description: The task list and test script for K18, verify and repair stations, preview environments, the QA teammate, shadow verdicts, the risk analyzer and autonomy levels.
tags: [kombuisco, specs, kombuisco-18-verify-previews-autonomy]
---

# Kombuis K18: Verify, repair, previews, QA and autonomy: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Verify station runs the check suites in a sandbox; one result record per suite. _R1.1_
- [ ] 2. Repair station: coding teammate, attempt limit per product, commit tagged `repair`. _R1.2, R1.3_
- [ ] 3. Preview environment per pull request on the accelerator; link on the pull request; removed on merge or close. _R2_
- [ ] 4. QA teammate runs the preview, follows the criteria, records steps and screenshots; findings become test cases or defects. _R3_
- [ ] 5. Shadow verdicts recorded beside each item; agreement rate per gate; promotion as a recorded decision, to suggest only. _R4_
- [ ] 6. Risk analyzer: rule table first, then the model for uncovered calls; High and Unknown calls wait for confirmation. _R5_
- [ ] 7. Autonomy levels: no level allows a merge; level changes are owner decisions, audited. _R6_
- [ ] 8. QA, preview and repair runs count against teammate and product budgets. _R7_
- [ ] 9. Screens: the verify and repair results on the run detail; the preview link; the shadow agreement; the risk confirmation request. Built on K08 layouts. _R1 to R6_
- [ ] 10. Root `npm test` green; stop for the owner's review.

**Test script.** A pull request fails its contract check: repair runs and its commit is tagged; after the last attempt the run waits. A preview is listed and removed on merge. A High-risk tool call waits for confirmation. An automated approver's verdict cannot approve an item.
