---
type: Task List
title: 'Kombuis K06: integrations and git sync: tasks'
description: The task list and test script for K06, the four integration services and git sync for code.
tags: [kombuisco, specs, kombuisco-06-integrations]
---

# Kombuis K06: integrations and git sync: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Shared library `src/integrations/lib/`: links reader and writer, field ownership, revision watcher, retry queue. _R2, R3, R10.2_
- [ ] 2. Folder layout and seed: `system/kombuisco/integrations/<system>/` with empty files; test that the seed holds no sample rows. _R10.2_
- [ ] 3. Store writes from integrations go through the store library and are audited with the service as actor. _R4.2, R4.3_
- [ ] 4. Jira service: webhook receiver, polling fallback, inbound field mapping. _R1, R4_
- [ ] 5. Jira outbound: owned fields only, through the write gate; outbox when the gate is closed. _R5_
- [ ] 6. Bitbucket service: repositories, branches, pull requests, reviews and build status in code records. _R7.1_
- [ ] 7. Bitbucket outbound: open and update pull requests teammates prepared; post gate results. No merge. _R7.2, R5.3_
- [ ] 8. Target Process service: portfolio epics, features, stories, releases; two-way under the same rules. _R9_
- [ ] 9. Conflict handling: merge teammate with a confidence score; conflict files; Question in the Commons. _R6_
- [ ] 10. Figma service, read-only: files, frames, FigJam boxes and arrows; `external` keys `figma:<file-key>`. _R8_
- [ ] 11. Isolation: a stopped service queues revisions; the factory keeps working; queue drains on restart. _R10.1_
- [ ] 12. Credentials are named, never stored; a test scans the folder for secret-shaped values. _R1.3_
- [ ] 13. Fake adapters in `test/fixtures/` for each system; no test makes a real fetch (grep test). _R11.1_
- [ ] 14. Root `npm test` green; `npm run test:live:devtools` read-only check still passes; stop for the owner's review.

**Test script.** Edit a story in the factory and in Jira; the factory owns acceptance criteria, Jira owns the sprint; a conflicting status change becomes a conflict file and a Question in the Commons; with `DEVTOOLS_WRITES` unset, every outbound write is in the outbox and none is sent; stop the Jira service, edit records, start it again, and the queue drains.
