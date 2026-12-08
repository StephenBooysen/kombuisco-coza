---
type: Design
title: 'KombuisCo K02 — Factory API contract and the files store: design'
description: The OpenAPI-first API, the revision check, the folder layout, the store library, the index and the event log.
tags: [kombuisco, specs, kombuisco-02-api-and-store]
---

# KombuisCo K02 — Factory API contract and the files store: design

> **Status: spec written 2026-12-05; built 2026-12-05, waiting for the owner's review.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Shape

One Node.js process per role (API, orchestrator workers, sandbox runners) built from one codebase (`kombuisco-architecture.md`,
"Native Node.js approach"). This phase builds the API process and the store library. The existing host keeps its
lifecycle engine and apps; the new `/v1` API sits beside them and the old routes move onto it over K08 to K11.

```mermaid
flowchart LR
  C[Chrome and VS Code clients] -->|OpenAPI /v1| API[Factory API]
  I[Integration services] -->|store library| FS[(Folder: factory/)]
  API --> ST[Store library]
  ST --> FS
  FS -->|watch| IDX[In-memory index]
  API --> IDX
  API --> EV[Daily event log]
  API -->|SSE| C
```

## Store library (`src/kombuisco/store/`)

| Function (as built) | Behaviour |
| --- | --- |
| `read(path)` | Parses front matter and body; returns the record with `revision` |
| `create(path, data, body)` | Refuses when the file exists; writes revision 1 through tmp and rename; appends the event |
| `update(path, change, { ifMatch })` | Takes the lock; 428 without `ifMatch`, 409 with the current record when stale; writes tmp, renames; bumps the revision; appends the event |
| `transaction(paths, fn)` | Lock files for a multi-file change, in sorted order; released in `finally` |
| `adoptChange(path)` | The watcher's: a change made outside the store (K02-4) |
| lists | Answered by the index (`src/kombuisco/index/record-index.js`), never by scanning on each call |

Path segments are validated the way `src/apps/teammate/src/store/fs-store.js` does (the FsStore pattern in
`CLAUDE.md`). The front matter parser is in-house; YAML goes through `js-yaml`.

## The index and the watcher

The index holds, per record: id, type, status, revision, path, and the front matter fields. It is built at start-up by
scanning the folder, then kept current by `chokidar` (already a dependency). A change from outside the API updates the
index and is recorded in the event log as `source: file`, with no revision check.

## Revision check

```text
PATCH /v1/work-items/EP-042
If-Match: "14"
→ 200 + ETag "15"           when the file is at revision 14
→ 409 problem+json + current record   when it is at 15
→ 428 problem+json           when If-Match is missing
```

## Events

One file per day, `events/2026-12-05.md`, each event a fenced YAML block with `at`, `type`, `actor`, `record`, `revision`.
Server-sent events read the same stream, so a client that reconnects can replay from `Last-Event-ID`.

## Open points for the spec review

- Whether `/v1` lives in the host process or a separate process (decided with D9 and the deployment question).
- Lock-file timeout and stale-lock recovery (suggested: 10 seconds, then refuse with 503).

## Decisions taken at the start of the build (2026-12-05, accepted by the owner the same day)

| # | Point | Decision | Why |
| --- | --- | --- | --- |
| K02-1 | Where `/v1` runs | In the host process for now, mounted at `/v1` by `src/noobly.js`. The API itself is a plain `(req, res)` handler with an in-house router (`src/kombuisco/api/`), so it can be lifted into its own `node:http` process later with no change | Native Node.js approach (no web framework); one process until load or isolation asks for more (A1) |
| K02-2 | Live updates (D7, decided: SSE) | Server-sent events, as R5.2 and the architecture propose; the owner confirmed D7. The host already uses SSE; socket.io is only in the wiki's execution monitor. If the owner picks socket.io, only the transport changes: the event log is the same | Reversible, and the proposed option |
| K02-3 | The folder | `data/kombuisco/` (`KOMBUISCO_DIR` overrides), not `data/factory/`, which the Software Factory app already uses. Written by the KombuisCo seed on first start; a blank data folder gets the settings only | D6: local disk |
| K02-4 | Hand edits and the revision (D6) | A hand edit is never checked, but it moves the revision: the watcher writes `revision` one above the last one the index knew, by changing that one line of the front matter (the rest of the file is left as the person wrote it) and records `source: file` in the event log. A file whose revision went up was written by another process through the store library, which logged its own event | Without it, a client holding revision 14 would overwrite a hand edit with `If-Match: "14"`, a silent overwrite (R2.4) |
| K02-5 | Locks | One lock file per record path (`<file>.lock`, created with `wx`), also for single-record writes, taken in sorted order for multi-file changes. Wait up to 10 seconds, then 503 `store-busy`. A lock older than 30 seconds, or held by a process on this host that has gone, is removed | The suggestion above |
| K02-6 | A record as returned | Its front matter fields, plus `body` (markdown) and `path` (read only), with `ETag: "<revision>"`. `Accept: text/markdown` returns the file as it is (for the VS Code virtual file system). `PATCH` takes a JSON merge patch (RFC 7396) of the same shape; `id`, `type`, `revision`, `path`, `product`, `epic` and `created_*` cannot be changed. `If-Match: *` is refused (428): it would overwrite blind | APP-2 "Records as returned" |
| K02-7 | Stale revision status | 409 with the current record, as R2.3 says (not 412) | The spec |
| K02-8 | Ids | By type: `ID-` idea, `EP-` epic, `FT-` feature, `ST-` story, `TK-` task, `DEF-` defect, `ADR-` and `TC-` artifacts (`AR-` other artifacts), gates `PP-`/`DP-`/`BP-`/`GL-` plus the record's number (PP-031 for EP-031), `HO-` handover, `PO-` post, `RUN-` run. The next number is the larger of a counter in `.kombuisco/ids/` (hidden, under a lock) and the index's highest | The reference screens' ids; the counter stops two processes taking one id before the watcher catches up |
| K02-9 | Where records go | `products/<p>/product.md`; `ideas/`, `defects/`, `gates/`, `handovers/` under the product; `epics/<EP>-<slug>/epic.md` with `features/`, `stories/`, `tasks/` and `artifacts/` under the epic; `commons/channels/<channel>/channel.md` and its posts; `runs/<day>/RUN-n.md`; `settings/teammates/<id>.yaml` | `kombuisco-application-architecture.md` folder layout and the Product Studio layout |
| K02-10 | Approvals in K02 | `PATCH /v1/approvals/{id}` cannot change `votes` or `status` (422): votes are cast through the gate's own actions in K05 | Governance: nobody approves on someone else's behalf by editing the record |
| K02-11 | Who may call `/v1` until K03 | The host's signed-in person (session cookie, with the CSRF header on writes): reads need `read`, writes `draft`, `/settings` and the index `set-budgets` (Owner). K03 replaces this with factory tokens and `access.yaml` | The access roles that exist today |
| K02-12 | Problem types | `type` is `/v1/problems/<code>`, which the API serves as a short description | RFC 9457 asks for a type a person can look up |
