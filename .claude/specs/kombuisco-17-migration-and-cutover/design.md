---
type: Design
title: 'KombuisCo K17 — Migration and cutover: design'
description: How the rename, the copy-verify migration, the client retirement and the scale check are sequenced so nothing is lost.
tags: [kombuisco, specs, kombuisco-17-migration-and-cutover]
---

# KombuisCo K17 — Migration and cutover: design

> **Status: spec written 2026-12-05.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Sequence

```mermaid
flowchart LR
  B[Backup and verify] --> C[Copy data to KombuisCo layout in a new folder]
  C --> V[Verify revisions and hashes]
  V -->|mismatch| X[Stop; keep old folder]
  V -->|match| S[Switch the folder setting]
  S --> R[Rename strings and identifiers]
  R --> RT[Retire clients per D3]
  RT --> P[Perf at 10 times seed volume]
  P --> D[Docs and steering updated in the same change]
```

## Copy, never move

The migration writes a new folder beside the old one. The old folder stays until the owner has used the new one for a week. A
switch is one setting in `settings/factory.yaml`, so a rollback is a setting change.

## Verification

For each record, the migration compares the revision and a SHA-256 of the body in old and new. Any mismatch stops the run and
lists the records. A record with no revision in the old store gets revision 1 and is listed in the report.

## Retirement

The clients named in D3 (Electron, the Teams app and bot) are removed in one change: their folder, their routes, their tests and their lines in the steering docs.
A check fails the build if a retired route is still registered.
