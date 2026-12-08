---
type: Task List
title: 'KombuisCo K03 — Identity and access: tasks'
description: The task list and test script for KombuisCo K03, sign-in with Google or Entra, roles and service identities.
tags: [kombuisco, specs, kombuisco-03-identity-and-access]
---

# KombuisCo K03 — Identity and access: tasks

> **Status: built 2026-12-06, waiting for the owner's review** (`../../phases/kombuisco-03-summary.md`). `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [x] 1. D4 decided: Google first; local sign-in at first; Entra later. _Part 0_
- [x] 2. `settings/auth.yaml` and `settings/access.yaml` schemas, with tests. _R4.1_
- [x] 3. Google OIDC with PKCE and the `hd` domain check. _R1_
- [x] 4. Entra OIDC for one tenant; groups mapped to roles. _R2_
- [x] 5. `POST /v1/auth/session`: token validation and factory token issue; refresh. _R3_
- [x] 6. Server-side role check on every `/v1` route. _R4.2_
- [x] 7. Work role does not grant permission (test). _R4.3_
- [x] 8. Service identities for teammates and integration services, with a fixed non-approver role set. _R5.1, R5.2_
- [x] 9. Audit log shows the acting identity on every write. _R5.3_
- [x] 10. Secret references only in settings; secret values never in responses or logs (test). _R6_
- [x] 11. Local sign-in kept at first alongside Google; removal is a later decision. _R7_
- [~] 12. Root `npm test` green; summary; stop for the owner's review. _All_

## Test script

1. A person with an address outside the allowed domain signs in: refused.
2. A teammate token asks to approve a gate: refused, and the refusal is in the audit log.
3. A change by a service identity shows that identity in the audit log.
4. A search of responses and logs for a known secret value finds nothing.

All four are in `test/kombuisco/identity.test.js` (named "test script 1" to "test script 4"), with the rest of K03's tests.
