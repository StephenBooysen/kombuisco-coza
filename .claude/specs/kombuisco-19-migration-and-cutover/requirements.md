---
type: Requirements
title: 'Kombuis K19: Migration and cutover: requirements'
description: The rename of code identifiers to Kombuis, the retirement of the Electron window and the Teams app, the move of old routes onto the Factory API, and the data migration, in one reviewed change.
tags: [kombuisco, specs, kombuisco-19-migration-and-cutover]
---

# Kombuis K19: Migration and cutover: requirements

> **Status: spec written 2026-12-08, not started.** Roadmap K19. Sources: `../../steering/kombuisco-application-architecture.md` (Conflicts with the existing code); `../../steering/kombuisco-shared-rules.md` (Names); D2, D3 in the roadmap; decision G5 (2026-12-08).

Goal: the code matches the names and the architecture the target describes, in one change that can be reviewed and rolled back.

## R1. Identifiers (D2, G5)

1. THE package names (`nooblyjs-ai-*`), environment variables (`NOOBLY_*`), cookie names (`noobly.sid`, `noobly.csrf`), element ids, folder names, and code identifiers that contain the old name (for example `startKombuisCo`) SHALL be renamed to the Kombuis or kombuisco names.
2. THE component prefix SHALL stay `kr-` (D2).
3. Every rename SHALL be found by a search, and the search SHALL return nothing afterwards except the history and the phase summaries.

## R2. Clients (D3)

1. THE Electron window (`apps/electron/`, `npm run electron`) SHALL be removed.
2. THE Microsoft Teams app and bot (`src/teams/`, `apps/msteams/`) SHALL be removed. The Teams simulator in the tests SHALL be removed with it.
3. THE web portal SHALL serve Admin only (K17).

## R3. Routes

1. THE old routes SHALL move onto the Factory API (`/v1`) by K08 to K13, and K19 SHALL remove the old route modules that are no longer used.
2. A redirect SHALL keep each old page's link working for one release.

## R4. Data

1. THE data folder SHALL be migrated to the layout in CLAUDE.md, including `system/kombuisco/integrations/<system>/` (K06) and the `product/`, `design/`, `build/`, `operations/` and `security/` folders the studios use.
2. A migration script SHALL move records from the old locations, verify every hash, and write a report. It SHALL never overwrite a file.

## R5. Cutover

1. THE cutover SHALL have a dry run on a copy of the data folder, a rollback plan (restore the previous backup with `npm run restore`), and a signed-off checklist.
2. THE owner SHALL confirm the cutover before it runs.
