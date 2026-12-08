---
type: Requirements
title: 'KombuisCo K02 — Factory API contract and the files store: requirements'
description: The requirements for the OpenAPI 3.1 factory API, revisions on every record, and the files store with an in-memory index.
tags: [kombuisco, specs, kombuisco-02-api-and-store]
---

# KombuisCo K02 — Factory API contract and the files store: requirements

> **Status: spec written 2026-12-05; built 2026-12-05, waiting for the owner's review.** Roadmap item K02 in `../kombuisco-roadmap.md`. Sources:
> `../../steering/kombuisco-application-architecture.md` (APP-1, APP-2, "Storage without a database", "The Factory API");
> `../../steering/kombuisco-architecture.md` (A3, A8, "Index and Run State", "Event Bus").

Goal: the API is the product. Every record is a markdown file with a revision, every change is checked against that
revision, and the factory keeps no database.

## R1 — One contract

1. THE factory API SHALL be described in OpenAPI 3.1 under `/v1`, written before the routes it describes.
2. EVERY route SHALL appear in that file, and every route SHALL answer with the documented shape (contract test).
3. EVERY error SHALL be an RFC 9457 problem document.
4. THE resources SHALL be `/products`, `/work-items`, `/artifacts`, `/approvals`, `/handovers`, `/teammates`, `/runs`,
   `/commons/channels`, `/commons/channels/{id}/posts`, `/settings` (Admin only).

## R2 — Revisions

1. EVERY record SHALL carry a `revision` in its front matter, returned as its `ETag`.
2. EVERY update SHALL be a `PATCH` that requires `If-Match`. A missing header SHALL be refused with 428.
3. A stale `If-Match` SHALL be refused with 409, and the body SHALL carry the current record so the client can merge.
4. NOTHING SHALL be silently overwritten.

## R3 — Files, not a database

1. SETTINGS SHALL be `.yaml` files under `settings/`; every other record SHALL be `.md` with YAML front matter (APP-1).
2. EVERY write SHALL go to a temporary file in the same folder and then be renamed, so a reader never sees half a file.
3. MULTI-FILE changes SHALL take a lock file; the core and the integration services SHALL use one shared store library.
4. NO database, SQLite or other store SHALL be added. No version history SHALL be kept (A3).

## R4 — The index

1. AN in-memory index SHALL be built from the folder at start-up and kept current by a file watcher.
2. THE index SHALL never be the source of truth: deleting it SHALL rebuild it with no loss.
3. A file edited by hand SHALL reach the index within one second, and SHALL count as a change with no revision check
   (per D6).
4. SEARCH SHALL be BM25 keyword search over the index.

## R5 — Events and runs

1. EVERY write SHALL append one event to that day's file under `events/`.
2. `GET /v1/events` SHALL stream server-sent events, filtered by product, work item or channel (per D7).
3. EVERY agent run SHALL be one markdown file, updated as it progresses; a run SHALL resume from its file after a crash.

## R6 — Scale

1. THE index SHALL hold 10 times the seed volume and answer key lists within one second (`npm run perf`).
