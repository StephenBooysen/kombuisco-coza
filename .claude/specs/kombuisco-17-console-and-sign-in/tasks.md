---
type: Task List
title: 'Kombuis K17: Factory Console and sign-in: tasks'
description: The task list and test script for K17, sign-in in the order local then Google, the Console screens, conflict resolution, the audit log and the kill switch.
tags: [kombuisco, specs, kombuisco-17-console-and-sign-in]
---

# Kombuis K17: Factory Console and sign-in: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Sign-in provider order from `settings/auth.yaml`: local, then Google; Entra off until enabled. _R1.1, R1.3_
- [ ] 2. Sign-in screen with the organisation name from settings and the edition. _R1.2_
- [ ] 3. Console: settings (edition, providers, domains); Admin-only access. _R2.1, R2.3_
- [ ] 4. Access and roles: roles and approvals per person; changes audited. _R2.2_
- [ ] 5. Model routes and budgets: default, escalation, daily cap; spend this month; cap changes audited. _R3_
- [ ] 6. Quality-gate defaults with product overrides shown. _R4_
- [ ] 7. Integrations panel: health, last sync, conflicts waiting; down state. _R5_
- [ ] 8. Sync conflicts: side by side, merge proposal with confidence, pick or edit; write and audit. _R6_
- [ ] 9. Audit log with filters and CSV export. _R7_
- [ ] 10. "Stop everything" and resume, shared with K13 and K14; audited. _R8_
- [ ] 11. Web portal kept for Admin only; Platform split (repositories and containers to Ops). _R9_
- [ ] 12. Screens built on K08 layouts; no hardcoded content. _R1 to R9_
- [ ] 13. Root `npm test` green; stop for the owner's review.

**Test script.** Open the sign-in page: local sign-in comes first, then Google; the Entra option is absent. A person without the Admin role cannot open the Console. Resolve a sync conflict by using the factory version: the conflict file is gone, the record is updated, and the audit log shows one event. Press Stop everything: a run, an engagement and a rollout stop, and nothing restarts until an admin resumes.
