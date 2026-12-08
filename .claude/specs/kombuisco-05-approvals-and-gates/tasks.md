---
type: Task List
title: 'KombuisCo K05 — Approvals, gates and assigned approvers: tasks'
description: The task list and test script for KombuisCo K05, the four gates, named approvers, delegation and people-only merge.
tags: [kombuisco, specs, kombuisco-05-approvals-and-gates]
---

# KombuisCo K05 — Approvals, gates and assigned approvers: tasks

> **Status: built 2026-12-06, verified by the owner 2026-12-07.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [x] 1. Approvers named in work item front matter; each must hold Approver. _R1.1_
- [x] 2. Gate record schema and the four gate kinds. _R2.1, R2.2_
- [x] 3. Approval decision path with refusals and audit entries (tests for each refusal). _R1.3, R5.1_
- [x] 4. Must-pass checks and upstream acceptance block approval, with a reason. _R3.1_
- [x] 5. Send-back requires a reason; reason posted to the thread (K04). _R3.2_
- [x] 6. Delegation records and delegate role check. _R4_
- [x] 7. Remove L3 auto-merge; test that a teammate cannot merge. _R5.2_
- [x] 8. Go-live needs two approvers, one assigned. _R6_
- [~] 9. Approvals inbox with studio filters, saved views, List and Board. _R7_ — the inbox screen is built in the Chrome extension's approvals page (K07); studio filters, saved views and Board are open.
- [x] 10. `<kr-approval-gate>` wired to the record (states from K01). _R2.3_ — in the clients (K07): side panel, approvals page, VS Code webview.
- [v] 11. Root `npm test` green; summary; stop for the owner's review. _All_ — the KombuisCo tests are green (95) and the app suites (907) too; the host suite has one failure from before K04 (`test/strategy.test.js` step 3). The inbox screen and `<kr-approval-gate>` wiring (tasks 9, 10) are not built.

## Test script

1. A design item with an unaccepted ADR: Approve is disabled and says "Can't approve until ADR-020 is accepted".
2. A send-back with no reason: refused.
3. An agent asks to merge: refused, and the refusal is in the audit log.
4. A go-live with one approver: refused until the second approver votes.
