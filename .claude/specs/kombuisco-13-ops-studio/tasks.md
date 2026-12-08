---
type: Task List
title: 'Kombuis K13: Ops Studio: tasks'
description: The task list and test script for K13, platform on the local accelerator, releases and go-live, operations, incidents and the feedback router.
tags: [kombuisco, specs, kombuisco-13-ops-studio]
---

# Kombuis K13: Ops Studio: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Records and folders under `operations/`; seed creates empty folders only. _R7_
- [ ] 2. Sandbox runner adapter to `nooblyjs-accl-infrastructure` on the local VM, with a fake for tests; short-lived scoped credentials. _R1.5_
- [ ] 3. Environment catalogue with previews per pull request (removed after merge), version and drift. _R1.1_
- [ ] 4. Infrastructure changes with plan, policy and cost; approve; apply only after merge. _R1.2_
- [ ] 5. Drift alerts with "adopt into code" and "revert", each a recorded decision. _R1.3_
- [ ] 6. Golden-path templates listed. _R1.4_
- [ ] 7. Release plans; the go-live gate on the K05 card with its must-pass checks. _R2.1, R2.2_
- [ ] 8. Rollout steps, health against thresholds, progress; automatic rollback and the rollback record; stop a rollout. _R2.3, R2.4_
- [ ] 9. SLOs with error budget left; alerts with runbooks and acknowledgement; cost by environment. _R3_
- [ ] 10. Incidents: live timeline, commander, teammates' evidence, ranked causes, runbook steps that need approval, updates, close. _R4.1 to R4.4_
- [ ] 11. Incident channel restricted (lock marker, K15). _R4.5_
- [ ] 12. Feedback router: signals to work items; routes to Product confirmed by a person; duplicates merged with a count. _R5_
- [ ] 13. Metrics: DORA five, SLO attainment and cost per product shown in the Metrics screen. _R6_
- [ ] 14. Screens: Platform, Releases and go-live, Operations, Incidents, Feedback. Built on K08 layouts; no hardcoded content. _R1 to R5_
- [ ] 15. Root `npm test` green; stop for the owner's review.

**Test script.** Open a preview environment for a pull request; drift on staging shows as an alert, and "adopt" records a decision. Run a canary: a health sample above 1% errors rolls back once and shows on the release page. Open an incident: a runbook step waits for a person's approval before it runs. A production error signal becomes a defect for Build; a duplicate signal merges into it with a count.
