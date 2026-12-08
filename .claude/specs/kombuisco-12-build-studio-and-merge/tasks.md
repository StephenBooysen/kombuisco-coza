---
type: Task List
title: 'Kombuis K12: Build Studio and the merge write: tasks'
description: The task list and test script for K12, the build studio screens and the merge write through the Bitbucket write gate for people only.
tags: [kombuisco, specs, kombuisco-12-build-studio-and-merge]
---

# Kombuis K12: Build Studio and the merge write: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. `build/` record types and store folders; seed creates empty folders only. _R9_
- [ ] 2. Technical designs per epic per system; acceptance by the application architect. _R1_
- [ ] 3. Tasks: list, dependency graph, board; assign, take over, hand back (audited); definition-of-done checks. _R2_
- [ ] 4. The line: nine stations, folded empty stations, Finished today, run card, Stop all runs audited. _R3_
- [ ] 5. Run detail: station stepper, cost per station, retry from a station, approve the spec. _R4_
- [ ] 6. Merge write `bitbucket.pullRequest.merge` in the write gate; outbox when the gate is closed. _Design: The merge write_
- [ ] 7. Merge endpoint `POST /v1/pull-requests/{id}/merge`; refuses any token that is not a person's (before the gate). _R5.2_
- [ ] 8. Refusals: Critical open, must-pass failing, review incomplete, build package not approved. Each names the check. _R5.3_
- [ ] 9. Audit record with actor, PR, merged commit and the gate results snapshot. _R5.4_
- [ ] 10. No branch deletion in the write. _R5.6_
- [ ] 11. Pull requests screen: evidence pack, AI and security review, gates, live preview link (K18 for previews), inline and side-by-side diff, Merge for people only. _R5.1_
- [ ] 12. Testing screen: plan, coverage matrix, runs by level, quarantine decisions by a tester. _R6_
- [ ] 13. Defects: story, test and run; suggested and set severity; incident link. _R7_
- [ ] 14. Build package gate on the K05 card with the release candidate, test report, SBOM and must-pass checks. _R8_
- [ ] 15. Root `npm test` green; `npm run test:live:devtools` read-only check still passes; stop for the owner's review.

**Test script.** A coding teammate opens a pull request; the merge button is shown to a person and not to a teammate; with a Critical finding open, Merge is refused and the screen says so; with the review complete and the gates passing, a person merges: with the Bitbucket switch off the merge is in the outbox and not sent; with it on (fixtures only), the merge is sent once, and the audit record holds the commit and the gate results.
