---
type: Requirements
title: 'Kraal K06 — Integration services: requirements'
description: The requirements for the separate Jira, Bitbucket and Target Process sync services, two-way sync, field ownership and the merge teammate.
tags: [kraal, specs, kraal-06-integration-services]
---

# Kraal K06 — Integration services: requirements

> **Status: spec written 2026-12-05, not started.** Roadmap item K06 in `../kraal-roadmap.md`. Depends on D5 and D6. Sources:
> `../../steering/kraal-application-architecture.md` ("Integration services", conflicts 2 to 4 and 7);
> `../../steering/kraal-architecture.md` (A3, A8, "Integration services").

Goal: the factory's files and the master systems (Jira, Bitbucket, Target Process) agree, both ways, without the core calling any
of them. Today the Jira and Bitbucket sync runs inside the host, mostly read-only, and Target Process is out of scope.

## R1 — Separate processes

1. EACH system SHALL have its own service process (`jira-sync`, `bitbucket-sync`, `targetprocess-sync`), restartable on its own.
2. EACH service SHALL work only through the factory folder, never through the core's routes.
3. THE core SHALL keep working when a service is down.

## R2 — Links

1. EACH service SHALL keep `integrations/<system>/links.md`, mapping factory IDs to the system's keys, with the last revision synced on each side.

## R3 — Field ownership

1. EACH system's YAML mapping SHALL say which side owns each field.
2. AN OWNED field SHALL never be overwritten from the other side. The factory owns acceptance criteria and approvals; Jira may own sprint and assignee.

## R4 — Two-way sync

1. INBOUND changes SHALL be written through the store library, which bumps the revision.
2. OUTBOUND changes SHALL be records whose revision is newer than the last one sent.
3. WRITES to Jira and Bitbucket SHALL stay behind the write gate (`DEVTOOLS_WRITES`, an Owner's switch, a write token) until the owner ticks the sync verified.

## R5 — Merge

1. WHEN both sides changed the same field, the merge teammate SHALL merge where it is confident (a status that only moves forward,
   non-overlapping text).
2. WHEN it is not confident, it SHALL write a conflict file under `integrations/<system>/conflicts/` and post a question in the
   item's Commons channel (K04). A person decides.

## R6 — Queue

1. CHANGES made while a service is down SHALL queue as unsynced revisions and go out when it returns, once each.

## R7 — Forge

1. THE code forge SHALL be Bitbucket (pull requests, reviews, builds). The GitHub adapter SHALL stay only if the owner wants it.

## R8 — Target Process

1. THE Target Process service SHALL sync portfolio epics, features, user stories and releases, as D5 confirms.

## R9 — Visibility

1. EVERY synced record SHALL show a sync badge with the external key, "synced Xm ago", and a conflict state when a file is waiting.
