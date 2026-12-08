---
type: Requirements
title: 'KombuisCo K06 — Git sync for code: requirements'
description: 'The requirements for the git sync service: factory code changes pushed to Bitbucket, everything else written to the local folder.'
tags: [kombuisco, specs, kombuisco-06-integration-services]
---

# KombuisCo K06 — Git sync for code: requirements

> **Status: spec rewritten 2026-12-05 (D5), not started.** Roadmap item K06 in `../kombuisco-roadmap.md`. Sources: the owner's
> decision D5 (2026-12-05); `../../steering/kombuisco-application-architecture.md` (APP-5, APP-6). D5 replaces the Jira and
> Target Process sync in that doc: those are out of this build and are in roadmap Part 4.

Goal: git is the only master system the factory syncs with, and only for code changes it makes. Everything else is a write to
the local folder.

## R1 — Scope

1. THE only sync SHALL be with git, for code changes the factory makes.
2. JIRA AND TARGET PROCESS SHALL NOT be synced in this build.
3. EVERY other record SHALL be written to the local folder only.

## R2 — Git service

1. A GIT SERVICE SHALL run as its own process. It SHALL commit factory code changes to a branch and push them.
2. THE core SHALL keep working when the service is down.
3. CHANGES queued while the service is down SHALL push once each, with no duplicates.
4. LINKS SHALL map each factory record to its branch and commit in `integrations/git/links.md`.

## R3 — Forge

1. THE code forge for pull requests, reviews and builds SHALL be Bitbucket. The GitHub adapter stays only if the owner wants it.

## R4 — Write gate

1. ANY outbound write to Bitbucket SHALL pass the write gate (`DEVTOOLS_WRITES`, an Owner's switch, a write token).
2. TESTS SHALL NOT write; they use `test/fixtures/atlassian.js`.

## R5 — Visibility

1. A record with a pushed branch SHALL show a sync badge with the branch name and "pushed Xm ago".
