---
type: Requirements
title: 'KombuisCo K17 — Migration and cutover: requirements'
description: The requirements for renaming to KombuisCo, migrating data to the KombuisCo folder layout, retiring the clients decided in D3, and proving the store at realistic volume.
tags: [kombuisco, specs, kombuisco-17-migration-and-cutover]
---

# KombuisCo K17 — Migration and cutover: requirements

> **Status: spec written 2026-12-05, not started.** Roadmap item K17. Depends on D2, D3, D9 and on K02 to K16 as they land. Sources:
> `../../steering/kombuisco-application-architecture.md` ("Conflicts with the existing code", open questions 1, 2 and 4);
> `../../steering/kombuisco-architecture.md` (open questions 4 and 5). Operational tools: `.claude/runbooks/backup-restore.md`, `npm run backup`, `npm run restore`, `npm run perf`.

Goal: the product is KombuisCo everywhere the owner sees it, its data is in the KombuisCo layout with nothing lost, the retired clients are gone,
and the file store is proven at realistic volume.

## R1 — Names

1. EVERY user-visible string, tab title and document heading SHALL say KombuisCo, per D2.
2. PACKAGE folders and identifiers SHALL be renamed to KombuisCo (D2), in one change, with tests and steering docs updated in the same change.

## R2 — Data migration

1. `data/` SHALL migrate to the KombuisCo folder layout (K02 R3.1) by a script that copies, never moves in place.
2. THE migration SHALL verify every record's revision and content hash, and SHALL refuse to finish if any record is missing.
3. A BACKUP SHALL be taken before migration and verified with `npm run backup --verify`.

## R3 — Retired clients

1. THE Electron window and the Microsoft Teams app and bot SHALL be removed from the build, their routes and their documentation, in the same change. The web portal SHALL stay for Admin only (D3).
2. THE steering docs (`CLAUDE.md`, `kombuisco-shared-rules.md` and the `kombuisco-*.md` documents) SHALL be updated in that change.

## R4 — Scale

1. `npm run perf` at 10 times the seed volume SHALL meet the one-second target for key lists.
2. IF the target is missed, the folder SHALL be split per product as the architecture allows, and the split SHALL be recorded.

## R5 — Compliance

1. THE audit retention period, the controls (SOC 2 or ISO 27001 as the owner chooses), and the licence checks on generated code SHALL be set per D9
   and recorded in `settings/factory.yaml`.

## R6 — Restore

1. A RESTORE into an empty folder SHALL reproduce every record with the same revision (`npm run restore`).
