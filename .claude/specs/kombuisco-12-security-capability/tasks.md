---
type: Task List
title: 'KombuisCo K12 — Security capability: tasks'
description: The task list and test script for KombuisCo K12, the independent Security capability with scope files, the three hacking modes, findings and gates.
tags: [kombuisco, specs, kombuisco-12-security-capability]
---

# KombuisCo K12 — Security capability: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [~] 1. D9 and D11 decided, except the Security Lead's name (open). _Part 0_
- [ ] 2. Security Lead named; Security teammates registered with their own memory and separate model route. _R1.1, R1.4, R1.5_
- [ ] 3. Restricted Security channel; builder reads excluded (test). _R1.6_
- [ ] 4. Threat model built from code and running system; gap findings against the design. _R1.3_
- [ ] 5. Scope file schema; scope check on every test request; refusal for out-of-scope hosts (test). _R2.1, R2.2_
- [ ] 6. Production window with approver sign-off; forbidden test kinds refused. _R2.3_
- [ ] 7. Code auditing on every change; scheduled full audit in parallel parts. _R3.1, R3.2_
- [ ] 8. Candidate findings rechecked for exploitability before reporting. _R3.3_
- [ ] 9. White box, gray box and black box modes with their knowledge limits and run times. _R4_
- [ ] 10. Attack sandbox with egress allow-list; kill switch (test). _R5.1, R5.3_
- [ ] 11. Minimal proof rule enforced in tester prompts and checked on output. _R5.2_
- [ ] 12. Findings: rating, deduplication, states, reproduction and fix proposals. _R6_
- [ ] 13. Severity gates: Critical blocks merge and go-live; High needs accepted risk, which is permanent (test: an accepted High risk is recorded with no expiry). _R7_
- [ ] 14. Retest by Security closes findings; retest recorded in Security memory. _R8_
- [ ] 15. Root `npm test` green; summary; stop for the owner's review. _All_

## Test script

1. A black-box test against a host not in the scope file: refused before it starts.
2. A Critical finding on a PR: the build gate is blocked with the reason.
3. A High finding: the approver accepts the risk; it stays on the record as permanent and appears in the approver's inbox.
4. The fix is made by a builder: the finding stays open until Security retests it.
