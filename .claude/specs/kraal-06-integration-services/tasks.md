---
type: Task List
title: 'Kraal K06 — Integration services: tasks'
description: The task list and test script for Kraal K06, the separate sync services for Jira, Bitbucket and Target Process.
tags: [kraal, specs, kraal-06-integration-services]
---

# Kraal K06 — Integration services: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Decide D5 (Target Process in scope; order of systems). _Part 0_
- [ ] 2. Three service entry points, each restartable alone; no core route calls. _R1_
- [ ] 3. `links.md` read and write through the store library. _R2_
- [ ] 4. Field mapping schema with owner and direction; ownership enforced (test). _R3_
- [ ] 5. Inbound writes bump revisions; outbound finds records newer than last sent. _R4.1, R4.2_
- [ ] 6. Write gate in front of every outbound call (test that nothing sends by default). _R4.3_
- [ ] 7. Merge teammate: confident merge rules and conflict files. _R5_
- [ ] 8. Questions posted to Commons for conflicts. _R5.2_
- [ ] 9. Queue and once-only delivery after an outage (test). _R6_
- [ ] 10. Bitbucket forge adapter for pull requests, reviews and builds. _R7_
- [ ] 11. Target Process sync for epics, features, stories and releases. _R8_
- [ ] 12. Sync badge states on records. _R9_
- [ ] 13. Root `npm test` green; summary; stop for the owner's review. _All_

## Test script

1. Edit a story title in Jira: the markdown record changes within one sync.
2. Change the same field on both sides: a forward status is merged; overlapping text makes a conflict file and a Commons question.
3. Stop `jira-sync`, edit a record, start it again: the change arrives once.
4. With `DEVTOOLS_WRITES` unset, an outbound change is recorded and nothing is sent.
