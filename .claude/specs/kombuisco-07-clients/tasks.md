---
type: Task List
title: 'KombuisCo K07 — Clients: Chrome extension and VS Code extension: tasks'
description: The task list and test script for KombuisCo K07, the Chrome (and Edge) side panel and the VS Code extension.
tags: [kombuisco, specs, kombuisco-07-clients]
---

# KombuisCo K07 — Clients: Chrome extension and VS Code extension: tasks

> **Status: built 2026-12-07, waiting for the owner's review.** Not yet loaded in Edge, nor run in VS Code's Extension Development Host. `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [x] 1. D3 decided: portal for Admin only; Electron and the Teams app removed. _Part 0_
- [x] 2. Rename `apps/edge` to the KombuisCo extension; one MV3 build for Chrome and Edge; tests moved with it. _R1.1_
- [x] 3. Side panel shell: 44 px header, 360 to 420 px, Needs you count. _R1.2_
- [x] 4. Full-tab extension pages: roadmap, approvals, Commons, teammates. _R1.3_
- [x] 5. Context lookup by key on Jira, Bitbucket and Target Process pages. _R2_ (`GET /v1/work-items?external=`)
- [x] 6. Notifications through SSE, with alarm fallback. _R3_ (`GET /v1/commons/posts?notify=me`)
- [x] 7. VS Code extension scaffold; activity-bar icon and status bar item. _R4.4_
- [x] 8. Tree views for work items, tasks, reviews, teammates, channels. _R4.1_
- [x] 9. Commands: pick up, hand to a coding teammate, take back, open design, post to Commons. _R4.2_
- [x] 10. Webviews for run detail and approvals from the components. _R4.3_
- [x] 11. Virtual file system with `ETag` saves and the merge view on 409. _R5_
- [x] 12. Client scan: no private routes; no secret in either client (test). _R6_
- [~] 13. Root `npm test` green; `npm run test:chrome` green; summary; stop for the owner's review. _All_ — see the summary for the test results.

## Test script

1. In Edge, open a Jira issue linked to a story: the side panel shows the story, its gate and its thread.
2. In VS Code, open a story from the tree, edit its body, save with a stale revision: the merge view opens and nothing is lost.
3. Approve a gate from the side panel: the same gate shows approved in the full tab.
