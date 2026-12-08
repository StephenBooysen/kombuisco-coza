---
type: Phase Summary
title: 'KombuisCo K02 — Factory API contract and the files store: summary'
description: 'The summary of KombuisCo K02: the OpenAPI 3.1 contract for /v1, revisions with If-Match on every record, the files store library with lock files and a daily event log, the in-memory index with BM25 and a file watcher, resumable agent runs, server-sent events, the tests and the scale numbers.'
tags: [kombuisco, phases, kombuisco-02-api-and-store]
---

# KombuisCo K02 — Factory API contract and the files store: summary

> **Built 2026-12-05, waiting for the owner's review.** Spec: `.claude/specs/kombuisco-02-api-and-store/` (decisions K02-1
> to K02-12 in its design). Roadmap: `.claude/specs/kombuisco-roadmap.md` K02.

## What was built

All in `src/kombuisco/`, with no new dependency (`js-yaml` and `chokidar` were already there).

- **The contract** (`api/openapi.yaml`, served at `/v1/openapi.yaml`): OpenAPI 3.1 for every route: `/products`,
  `/work-items`, `/artifacts`, `/approvals`, `/handovers`, `/teammates`, `/runs`, `/commons/channels` and their `/posts`,
  `/settings`, plus `/search`, `/index`, `/events` and the problem types. Each operation names the permission it needs.
- **Problem details** (`api/problem.js`): every error is `application/problem+json` (RFC 9457) with a `type` of
  `/v1/problems/<code>`, which the API also serves.
- **The store library** (`store/`): the only code that writes the folder, written so an integration service can use it
  as it is. Every change takes the record's lock file, checks the revision the caller read (428 without `If-Match`, 409
  with the current record when stale), writes a temporary file, fsyncs and renames it, bumps `revision` and appends one
  event to `events/<day>.md`. Locks wait 10 seconds (then 503) and clear when stale.
- **The index** (`index/`): built from the folder at start-up, holding front matter only, with BM25 search kept up to
  date one record at a time. A file watcher (chokidar) keeps it current with hand edits (D6) and with other processes'
  writes. A hand edit moves the revision by changing only that line (K02-4) and is logged with `source: file`.
- **Runs** (`runs.js`): one markdown file per run (`runs/<day>/RUN-0001.md`). Each finished step's output is written as
  it finishes, so a run left open by a crash resumes on the next start without repeating them. One kind ships with K02:
  `index-check`, which compares the live index with one built from the files.
- **The handler** (`server.js`, `api/router.js`, `api/routes.js`): plain Node.js `(req, res)` with an in-house router
  whose patterns are the OpenAPI paths. Mounted at `/v1` by `src/noobly.js` over `data/kombuisco/` (`KOMBUISCO_DIR`). Until K03
  the caller is the host's signed-in person; the API's permissions (read, write, hire, admin) map to today's access
  roles, and refusals are audited.
- **Events** (`api/sse.js`): `GET /v1/events` streams the log as server-sent events, filtered by `product`,
  `work_item` (an epic includes its stories) or `channel`. A client reconnecting with `Last-Event-ID` gets each missed
  event once.
- **The seed** (`seed.js`): the folder layout of the architecture. The settings files are always written (with
  `[PLACEHOLDER]` where D9 and D11 are open); the sample content follows the Acme Retail story: product `delivery`, epic
  `EP-031` Same-day delivery slots with its stories, tasks, PRD and ADR-020, gate `PP-031`, the Commons channels
  (Security's restricted), teammates and a memory note. A blank data folder gets the settings only.

## Tests

| Test | Covers | Result |
| --- | --- | --- |
| `test/kombuisco/store.test.js` (10) | front matter; one-line revision edits; paths; create and update with 428 and 409; atomic writes; two processes racing for one revision; lock timeout and stale locks; the event log; another process's events; ids | pass |
| `test/kombuisco/index.test.js` (9) | the seeded layout; a blank folder; rebuild with nothing lost; BM25; a hand edit inside a second with `source: file`; new, damaged and deleted files; another process's write with no second event; duplicate ids; a run resumed after a crash | pass |
| `test/kombuisco/api.test.js` (13) | records as JSON and markdown; test script steps 1, 2, 3 and 5; read-only fields; creating work items, gates, posts and teammates; the restricted channel; permissions; settings; every error type; the event stream; runs; rebuilding the index | pass |
| `test/kombuisco/contract.test.js` (6) | routes and contract match both ways with the same permissions; every operation's 401, success, 404, 428 and 409 checked against its documented status, headers and schema | pass |
| `test/kombuisco/host.test.js` (3) | `/v1` in the host: the folder in `DATA_DIR/kombuisco`, session sign-in, CSRF on writes, access roles, audited refusals | pass |

Run them with `node --test --test-force-exit test/kombuisco/*.test.js` (59 tests, about 20 seconds).

**Root `npm run test:host`.** 504 tests: 501 pass and 3 fail. The 3 are the failures recorded before K01 (K01 summary),
for reasons outside K02: the OKF index and the shared-rules copy (both read `nooblyjs-ai-shared-rules.md`, removed under
D1, so `npm run docs:okf` cannot run either), and `test/strategy.test.js` step 3 (a budget by value stream). Every other
host test still passes, now with `/v1` mounted and a factory folder seeded in each test's data folder.

## Performance

- `npm run perf` (10 times the seed, R6.1): the six `/v1` pages answer in 6 to 23 ms (median). Three NooblyJS pages miss
  the 1 s target (Home · Overview 1.3 s, For you about 1 s, Metrics 2.2 s). The last commit, before K02, misses the same
  three (1.4 s, 1.1 s, 2.3 s), so those misses predate K02 and are not caused by it. Phase 13 measured 141 ms for the slowest, so they have
  grown since; not part of K02.
- `npm run perf:kombuisco` (new; 100,000 records in 2,000 epics): the index builds in about 16 s at start-up and takes about
  400 MB of memory. A page of stories answers in 50 ms, the largest page (500) in 58 ms, a two-word search in 164 ms and
  a record from its file in 3 ms. The first run found lists at 1.2 s, because every list sorted with a locale-aware
  compare. Each entry now carries a sort key worked out once.

## Test script (spec)

1. `PATCH /v1/work-items/ST-312` with `If-Match: "1"` after it moved to revision 2: 409, with `current` and its ETag.
2. The same `PATCH` without `If-Match`: 428.
3. Edit `data/kombuisco/products/delivery/epics/EP-031-same-day-delivery-slots/stories/ST-309-….md` in an editor: `GET
   /v1/work-items/ST-309` shows it within a second at revision 2, and `data/kombuisco/events/<today>.md` ends with
   `record.changed`, `source: file`.
4. `POST /v1/index/rebuild` as an Owner (or restart): the same record count and types.
5. Open `/v1/events?work_item=EP-031`, change ST-310, reconnect with `Last-Event-ID`: the missed change arrives once.

## Open, for the owner

1. **D7 (live updates).** Built as server-sent events (K02-2). *Confirmed by the owner, 2026-12-05.*
2. **The decisions K02-1 to K02-12** (*accepted by the owner, 2026-12-05*) in the design, in particular: `/v1` in the host process for now (K02-1); the
   folder at `data/kombuisco/` (K02-3); hand edits moving the revision (K02-4); approvals' votes not editable until K05
   (K02-10).
3. **Start-up time at scale.** About 16 s at 100,000 records, mostly reading and parsing YAML. It is fine at today's
   volume; if a folder approaches that size, the build can be spread over worker threads or the folder split per
   product, as the architecture suggests.
4. **The three slow NooblyJS pages** in `npm run perf`. They were slow before K02. The bugs-and-changes list went with the
   old documents (D1), so they could become a small item in the KombuisCo roadmap if those pages stay until K17.
5. Still open from K01: the frame's brand, and where the KombuisCo app shell goes in the phase order.
