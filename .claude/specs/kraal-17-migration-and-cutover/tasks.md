---
type: Task List
title: 'Kraal K17 — Migration and cutover: tasks'
description: The task list and test script for Kraal K17, the rename, the verified data migration, client retirement, scale and compliance settings.
tags: [kraal, specs, kraal-17-migration-and-cutover]
---

# Kraal K17 — Migration and cutover: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Decide D2 (names and prefix) and D3 (clients). _Part 0_
- [ ] 2. Rename user-visible strings and headings to Kraal. _R1.1_
- [ ] 3. Rename identifiers and folders as D2 decides, in one change. _R1.2_
- [ ] 4. Backup taken and verified before migration. _R2.3_
- [ ] 5. Copy-only migration into a new folder; old folder kept. _R2.1_
- [ ] 6. Revision and hash verification; refusal on any missing record (test). _R2.2_
- [ ] 7. Folder switch as one setting; rollback by setting (test). _R2.1_
- [ ] 8. Retire the clients D3 names, with steering doc updates in the same change. _R3_
- [ ] 9. Build check refusing any registered retired route (test). _R3.1_
- [ ] 10. `npm run perf` at 10 times seed volume; split per product if needed and recorded. _R4_
- [ ] 11. Compliance settings in `settings/factory.yaml` per D9. _R5_
- [ ] 12. Restore into an empty folder reproduces every revision (test). _R6_
- [ ] 13. Root `npm test` green; summary; stop for the owner's review. _All_

## Test script

1. Migrate a copy of `data/`: the verification reports every record matched.
2. Switch the folder setting back to the old folder: the app shows the old data.
3. `npm run perf`: key lists answer within one second.
4. Restore a backup into an empty folder: every record's revision matches.
