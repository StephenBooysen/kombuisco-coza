---
type: Requirements
title: 'Kombuis K06: integrations and git sync: requirements'
description: Four integration services (Jira, Bitbucket, Target Process, Figma) that keep outside tools in step with the factory folder, with field ownership, links, conflicts and git sync for code.
tags: [kombuisco, specs, kombuisco-06-integrations]
---

# Kombuis K06: integrations and git sync: requirements

> **Status: spec written 2026-12-08, not started.** Roadmap K06 in `../kombuisco-roadmap.md`. Was deferred; scheduled by decision G4 (2026-12-08). Sources: `../../steering/kombuisco-application-architecture.md` (Integration services, APP-6); `../../steering/kombuisco-architecture.md` (Integration services, A8); `../../steering/design/gap.md` §16 (answer 4).

Goal: outside tools (Jira, Bitbucket, Target Process, Figma) stay in step with the factory folder. Each runs as its own service, and the core never calls them. Every outbound write goes through the write gate, and no integration writes a record except through the store library.

## R1. Services

1. THE factory SHALL have four integration services, one per system: `jira`, `bitbucket`, `target-process` and `figma`. Each SHALL run as its own process, with its own credentials, and SHALL start and restart on its own.
2. THE core SHALL NOT call Jira, Bitbucket, Target Process or Figma. The services work only through the factory folder and the Factory API.
3. Each service's credentials SHALL be named in its settings (`*_ref: ENV_NAME`) and never stored in a file.

## R2. Links

1. Each system's `links.md` SHALL map every factory ID to the system's key and record the last revision synced on each side.
2. A work item's `external` list SHALL name its keys in other systems (`WOS-311`, `bitbucket:<repo>#42`, `tp:1234`, `figma:<file-key>`), and `GET /v1/work-items?external=<key>` SHALL find it (K07).

## R3. Field ownership

1. Each system's `fields.yaml` SHALL say, for each field, which side owns it. The factory owns acceptance criteria and approvals. The system owns its own fields (for example, sprint and assignee in Jira).
2. An owned field SHALL NOT be overwritten from the other side.

## R4. Inbound

1. Each service SHALL receive changes by webhook, with polling as a fallback.
2. Inbound changes SHALL be written to the records through the store library, which bumps the revision and lets the file watcher pick them up.
3. An inbound change SHALL be audited with the service as its actor.

## R5. Outbound

1. Each service SHALL find records whose revision is newer than the last one sent, and push the owned fields and status.
2. Every outbound write SHALL pass the write gate (`src/services/devtools/writes.js`): nothing is sent unless `DEVTOOLS_WRITES=true`, an Owner switched that system to Send, and a write token is set. Otherwise the write is recorded in the outbox.
3. No integration SHALL merge or delete (merge is K12, by a person only).

## R6. Conflicts

1. When both sides changed the same field, the service's merge teammate SHALL merge where it is confident: a status that only moved forward, or non-overlapping text edits.
2. When it is not confident, it SHALL write `system/kombuisco/integrations/<system>/conflicts/<id>.md` with both versions and its proposal, and post a Question in the work item's Commons channel.
3. A conflict SHALL stay open until a person decides it in the Console (K17). Nothing is overwritten until then.

## R7. Git sync for code

1. The Bitbucket service SHALL keep repositories, branches, pull requests, reviews, builds and code records in step with the factory.
2. Teammates SHALL open and update pull requests that they prepared, and post gate results to them. The Bitbucket service SHALL NOT merge (R5.3).
3. The git remote for code is Bitbucket (D5, decided 2026-12-06). GitHub is out of the first build.

## R8. Figma

1. The Figma service SHALL read files and boards (read-only in K06) for: the context card (K07A), the Design Studio's C4 import from a FigJam board, and the prototype and frame links on UX and stories.
2. The Figma service SHALL NOT write to Figma in K06.

## R9. Target Process

1. Target Process is in scope (decided 2026-12-08). Its service syncs portfolio epics, features, user stories and releases, two-way, under the same rules as R3 to R6.

## R10. Isolation and data

1. If a service is down, the factory SHALL keep working. Changes SHALL queue as unsynced revisions and go out when the service is back.
2. Each service's folder SHALL be `system/kombuisco/integrations/<system>/` (`links.md`, `fields.yaml`, `conflicts/`, `settings.yaml`). The seed SHALL create the folders empty, with no sample records (CHG-019).
3. Screens SHALL read integration status from the store, not from a hardcoded list (owner rule, 2026-12-08).

## R11. Tests

1. Tests SHALL NOT write to Jira or Bitbucket and SHALL NOT make a real fetch. They use `test/fixtures/atlassian.js` and fake Figma and Target Process responses in the fixtures.
2. A live read-only check uses `npm run test:live:devtools` and nothing else.
