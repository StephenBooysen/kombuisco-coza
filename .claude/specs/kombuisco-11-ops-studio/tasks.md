---
type: Task List
title: 'KombuisCo K11 — Ops Studio: tasks'
description: The task list and test script for KombuisCo K11, Ops Studio with releases, the go-live gate, canary rollback, incidents and feedback routing.
tags: [kombuisco, specs, kombuisco-11-ops-studio]
---

# KombuisCo K11 — Ops Studio: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Plan diff shown before infrastructure applies. _R1.1_
- [ ] 2. Production changes need the go-live gate (test). _R1.2_
- [ ] 3. Preview per pull request, destroyed on merge or close. _R2.1_
- [ ] 4. Pipeline gates that teammates cannot weaken (test). _R2.2_
- [ ] 5. Release record with evidence, notes, rollout and rollback plans. _R3.1_
- [ ] 6. Canary with live health and automatic rollback that says why. _R3.2_
- [ ] 7. Go-live gate: two approvers, one assigned; checks, canary and rollback readiness shown. _R4_
- [ ] 8. SLO display with error budget and status. _R5.1_
- [ ] 9. Alerts to on-call (Teams and factory) per Phase 23. _R5.2_
- [ ] 10. Incident evidence, likely causes and runbook steps. _R6.1_
- [ ] 11. Runbook steps refused without the commander's approval (test). _R6.2_
- [ ] 12. Post-incident review written to Knowledge and linked. _R6.3_
- [ ] 13. Route incidents to Build defects and SLO breaches to Product signals, with back-links. _R7_
- [ ] 14. Root `npm test` green; summary; stop for the owner's review. _All_

## Test script

1. A production change without the go-live gate: refused.
2. A canary that fails its health check: rolls back, and the release says so.
3. A runbook step with no commander approval: refused.
4. An SLO with its error budget at zero: a signal appears on the Product board, linked to the release.
