---
type: Task List
title: 'Kombuis K19: Migration and cutover: tasks'
description: The task list and test script for K19, the identifier rename, the client retirement, the route moves, the data migration and the cutover checklist.
tags: [kombuisco, specs, kombuisco-19-migration-and-cutover]
---

# Kombuis K19: Migration and cutover: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Cutover checklist written and signed by the owner before step 2. _R5.2_
- [ ] 2. Backup taken and hash-verified; rollback rehearsed on a copy. _Design: Sequence, Rollback_
- [ ] 3. Rename package names, environment variables, cookies, element ids and folder names; component prefix kept `kr-`. _R1.1, R1.2_
- [ ] 4. Search gate: no old name outside history and phase summaries. _R1.3_
- [ ] 5. Remove the Electron window (`apps/electron/`, `npm run electron`). _R2.1_
- [ ] 6. Remove the Teams app, bot and simulator, and their entries. _R2.2_
- [ ] 7. Web portal served for Admin only. _R2.3_
- [ ] 8. Remove old route modules with no screen left; one-release redirects for the rest. _R3_
- [ ] 9. Data migration script with `--dry-run`; hash verification; report; refuses existing targets. _R4_
- [ ] 10. Migration run on a copy, then on the real folder, after the owner's confirmation. _R5.1, R5.2_
- [ ] 11. Full test suites and the e2e suite green; backup after cutover. _Design: Sequence 6_
- [ ] 12. Stop for the owner's review and verification.

**Test script.** Search the repository for the old package names, environment variables and cookies: nothing is found outside the history and the phase summaries. Run the migration on a copy of the fixture folder: every record moves once, every hash matches, and the report lists each move. Restore the backup into an empty folder: the same counts and hashes as before the cutover.
