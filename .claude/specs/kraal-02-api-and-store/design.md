---
type: Design
title: 'Kraal K02 — Factory API contract and the files store: design'
description: The OpenAPI-first API, the revision check, the folder layout, the store library, the index and the event log.
tags: [kraal, specs, kraal-02-api-and-store]
---

# Kraal K02 — Factory API contract and the files store: design

> **Status: spec written 2026-12-05.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Shape

One Node.js process per role (API, orchestrator workers, sandbox runners) built from one codebase (`kraal-architecture.md`,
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

## Store library (`src/kraal/store/`)

| Function | Behaviour |
| --- | --- |
| `read(path)` | Parses front matter and body; returns record with `revision` |
| `write(path, record, { ifMatch })` | Compares `ifMatch` with the file's revision; writes tmp, renames; bumps revision; appends the event |
| `lock(paths)` | Lock files for multi-file changes; released in `finally` |
| `list(folder, filter)` | Answers from the index, never by scanning on each call |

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
