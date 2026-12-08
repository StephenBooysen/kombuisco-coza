---
type: Task List
title: 'KombuisCo K02 — Factory API contract and the files store: tasks'
description: The task list and test script for KombuisCo K02, the OpenAPI contract, revisions, the store library and the index.
tags: [kombuisco, specs, kombuisco-02-api-and-store]
---

# KombuisCo K02 — Factory API contract and the files store: tasks

> **Status: built 2026-12-05, waiting for the owner's review** (`.claude/phases/kombuisco-02-summary.md`). Decisions K02-1 to
> K02-12 are in `design.md`. `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [x] 1. Write the OpenAPI 3.1 file for `/v1` (every resource in R1.4): `src/kombuisco/api/openapi.yaml`, served at
      `/v1/openapi.yaml`. The owner's review of it is part of this phase's review. _R1.1, R1.4_
- [x] 2. RFC 9457 error helper used by every `/v1` route (`src/kombuisco/api/problem.js`; types served at `/v1/problems`). _R1.3_
- [x] 3. Store library: read, write with tmp and rename, revision bump (`src/kombuisco/store/`). _R3.2, R2.1_
- [x] 4. `If-Match` handling: 428 when missing (or `*`), 409 with the current record when stale. _R2.2, R2.3_
- [x] 5. Lock files for every change and multi-file changes, 10 s timeout (503), stale after 30 s or a gone process (K02-5). _R3.3_
- [x] 6. Folder layout created by the seed (`settings/`, `products/`, `commons/`, `teammates/`, `runs/`, `events/`,
      `integrations/`): `src/kombuisco/seed.js`, settings always, the Acme sample unless the data folder is blank. _R3.1_
- [x] 7. In-memory index built at start-up (`src/kombuisco/index/record-index.js`). _R4.1_
- [x] 8. File watcher with `chokidar`; hand edits counted as changes with no revision check, the revision moved by one
      line (K02-4); a change counts once the file has held still for 120 ms. _R4.3_
- [x] 9. Index rebuild (`POST /v1/index/rebuild`, and every start); test that nothing is lost. _R4.2_
- [x] 10. BM25 keyword search over the index, kept up to date record by record (`src/kombuisco/index/search.js`). _R4.4_
- [x] 11. Daily event log (`events/<day>.md`, fenced YAML blocks); every write appends one event. _R5.1_
- [x] 12. Server-sent events with `Last-Event-ID` replay, filtered (D7 assumed SSE, K02-2). _R5.2_
- [x] 13. Agent runs as one resumable markdown file (`src/kombuisco/runs.js`, kind `index-check`). _R5.3_
- [x] 14. Contract test: every route in the OpenAPI file exists and answers with the documented shape
      (`test/kombuisco/contract.test.js`). _R1.2_
- [x] 15. `npm run perf` at 10 times the seed volume (six `/v1` pages, 6 to 23 ms); `npm run perf:kombuisco` at 100,000
      records. _R6.1_
- [~] 16. Root `npm test`: the KombuisCo tests are green; the failures from before K01 remain (summary). Summary written;
      stopped for the owner's review. _All_

## Test script

1. `PATCH` a work item with a stale `If-Match`: 409 with the current record.
2. `PATCH` without `If-Match`: 428.
3. Edit a markdown file by hand: the index shows the change within a second, and the event log says `source: file`.
4. Delete the index: it rebuilds from the files with every record intact.
5. Open the event stream, make a change, reconnect with `Last-Event-ID`: the missed event arrives once.
