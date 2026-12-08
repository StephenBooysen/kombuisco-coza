---
type: Design
title: 'Kombuis K19: Migration and cutover: design'
description: How the rename, the client retirement, the route moves and the data migration are sequenced, verified and rolled back.
tags: [kombuisco, specs, kombuisco-19-migration-and-cutover]
---

# Kombuis K19: Migration and cutover: design

> **Status: spec written 2026-12-08, not started.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Sequence

1. **Freeze.** The owner pauses new feature work. A backup is taken with `npm run backup`, and its hashes are verified with `--verify`.
2. **Rename.** A scripted rename of the identifiers, reviewed as a diff, with the search in R1.3 as the gate.
3. **Retire clients.** Remove the Electron window and the Teams app and bot, with their tests and their entries in `hosted-apps.yaml`.
4. **Routes.** Remove the old route modules that have no screen left; add redirects for one release.
5. **Data.** Run the migration script on a copy of the data folder first (`--dry-run`), then on the real folder. The script moves records, verifies every hash, writes the report, and refuses any target that exists.
6. **Verify.** Full test suites; the e2e suite; `npm run backup` after the cutover.

## Rollback

The rollback is a restore of the backup taken in step 1, with `npm run restore -- <backup>` into an empty folder. Code rollback is the previous commit. Both are written in the cutover checklist before step 2.

## Tests

- A search test that finds no old package name, environment variable or cookie outside the history and the phase summaries.
- A migration test on a fixture folder: every record moves once, hashes match, the report lists each move, and an existing target is refused.
- A route test: each old link redirects for one release.
