---
type: Task List
title: 'Kombuis K14: Security capability: tasks'
description: The task list and test script for K14, the Security overview, findings with the High-risk expiry rule, engagements with the kill switch, threat models and scope files.
tags: [kombuisco, specs, kombuisco-14-security-capability]
---

# Kombuis K14: Security capability: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Records and folders under `security/`; seed creates empty folders only. _R2, R3, R4, R5_
- [ ] 2. Overview: open findings by severity and product; engagements running; items blocked by Critical findings with links. _R1_
- [ ] 3. Findings: severity, status, proof, reproduction, suggested fix, retest; restricted visibility. _R2.1, R2.4, R2.5_
- [ ] 4. Critical findings block merge and go-live; no acceptance possible. _R2.2_
- [ ] 5. Risk acceptance for High only: approver, reason, expiry date required. _R2.3_
- [ ] 6. Expiry job on the factory clock: lapse, return to Triaged, notify, block the gate; restart-safe. _Design: Expiry job_
- [ ] 7. Engagements: modes, scope check (refuse without approved scope), live log, budget, teammate. _R3.1 to R3.3_
- [ ] 8. Kill switch for an engagement: revoke token, cancel sandbox runs, audit. Shared with Stop all runs. _R3.4_
- [ ] 9. Sandbox egress allow-list from the scope file's in-scope hosts. _R3.5_
- [ ] 10. Threat models: built from code and the running system; gaps with source and task link; rebuild on demand. _R4_
- [ ] 11. Scope files: in and out of scope; approvals by the Security Lead and the product approver; re-approval after an edit. _R5_
- [ ] 12. Security teammates bound by the same rules (no approve, no risk acceptance, no merge). _R6_
- [ ] 13. Screens: overview, findings, engagements, threat models, scope files, and the Security approvals. Built on K08 layouts. _R1 to R5_
- [ ] 14. Root `npm test` green; stop for the owner's review.

**Test script.** A High finding is accepted with an expiry date; with the dev clock moved past it, the finding returns to Triaged and the item's gate blocks. A Critical finding offers no acceptance. An engagement without an approved scope file cannot start. Halting an engagement revokes its teammate's token and stops its sandbox runs.
