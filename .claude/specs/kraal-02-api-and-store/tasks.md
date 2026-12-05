---
type: Task List
title: 'Kraal K02 — Factory API contract and the files store: tasks'
description: The task list and test script for Kraal K02, the OpenAPI contract, revisions, the store library and the index.
tags: [kraal, specs, kraal-02-api-and-store]
---

# Kraal K02 — Factory API contract and the files store: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Write the OpenAPI 3.1 file for `/v1` (every resource in R1.4); review it with the owner. _R1.1, R1.4_
- [ ] 2. RFC 9457 error helper used by every `/v1` route. _R1.3_
- [ ] 3. Store library: read, write with tmp and rename, revision bump. _R3.2, R2.1_
- [ ] 4. `If-Match` handling: 428 when missing, 409 with the current record when stale. _R2.2, R2.3_
- [ ] 5. Lock files for multi-file changes, with timeout and stale-lock recovery. _R3.3_
- [ ] 6. Folder layout created by the seed (`settings/`, `products/`, `commons/`, `teammates/`, `runs/`, `events/`,
      `integrations/`). _R3.1_
- [ ] 7. In-memory index built at start-up. _R4.1_
- [ ] 8. File watcher with `chokidar`; hand edits counted as changes with no revision check. _R4.3_
- [ ] 9. Index rebuild on delete; test that nothing is lost. _R4.2_
- [ ] 10. BM25 keyword search over the index. _R4.4_
- [ ] 11. Daily event log; every write appends one event. _R5.1_
- [ ] 12. Server-sent events with `Last-Event-ID` replay, filtered. _R5.2_
- [ ] 13. Agent runs as one resumable markdown file. _R5.3_
- [ ] 14. Contract test: every route in the OpenAPI file exists and answers with the documented shape. _R1.2_
- [ ] 15. `npm run perf` at 10 times the seed volume. _R6.1_
- [ ] 16. Root `npm test` green; summary; stop for the owner's review. _All_

## Test script

1. `PATCH` a work item with a stale `If-Match`: 409 with the current record.
2. `PATCH` without `If-Match`: 428.
3. Edit a markdown file by hand: the index shows the change within a second, and the event log says `source: file`.
4. Delete the index: it rebuilds from the files with every record intact.
5. Open the event stream, make a change, reconnect with `Last-Event-ID`: the missed event arrives once.
