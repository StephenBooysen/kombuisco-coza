---
type: Task List
title: 'KombuisCo K06 — Git sync for code: tasks'
description: The task list and test script for KombuisCo K06, the git service for code changes and the Bitbucket write gate.
tags: [kombuisco, specs, kombuisco-06-integration-services]
---

# KombuisCo K06 — Git sync for code: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [x] 1. D5 decided: git only, for code; Jira and Target Process out of this build. _Part 0_
- [ ] 2. Git service as its own process; core keeps working when it is down. _R2.1, R2.2_
- [ ] 3. Links file `integrations/git/links.md` (record to branch and commit). _R2.4_
- [ ] 4. Queue with once-only push after an outage (test). _R2.3_
- [ ] 5. Bitbucket as the forge for PRs, reviews and builds; adapter beside GitHub. _R3_
- [ ] 6. Write gate in front of every Bitbucket write (test that nothing sends by default). _R4.1_
- [ ] 7. Sync badge with branch name and "pushed Xm ago". _R5_
- [ ] 8. Root `npm test` green; summary; stop for the owner's review. _All_

## Test script

1. A factory code change is pushed: one branch with one commit appears on Bitbucket.
2. Stop the git service, make a change, start it again: the change is pushed once.
3. With `DEVTOOLS_WRITES` unset, a push is recorded and nothing is sent.
