---
type: Design
title: 'Kombuis K06: integrations and git sync: design'
description: How the four integration services are separate processes that work only through the factory folder, how links, field ownership, conflicts and the write gate fit together.
tags: [kombuisco, specs, kombuisco-06-integrations]
---

# Kombuis K06: integrations and git sync: design

> **Status: spec written 2026-12-08, not started.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Shape

```mermaid
flowchart LR
  J[Jira service] -- webhook/poll --> S[(system/kombuisco/integrations/jira)]
  B[Bitbucket service] -- webhook/poll --> S2[(…/bitbucket)]
  T[Target Process service] --> S3[(…/target-process)]
  F[Figma service, read-only] --> S4[(…/figma)]
  S --> API[Factory API /v1]
  API --> UI[Clients and screens]
  J -. outbound through the write gate .-> JX[(Jira)]
  B -. outbound through the write gate .-> BX[(Bitbucket)]
```

- Each service is a separate Node.js process: `node src/integrations/<system>/index.js`, with its own environment and credentials.
- The services share one library, `src/integrations/lib/`: links reader and writer, field ownership, conflict files, the revision watcher, and the retry queue.
- Inbound writes go through the store library (`src/kombuisco/store/`), so they take the same locks and bump the same revisions as a person's edit.
- Outbound writes go through the write gate (`src/services/devtools/writes.js`), the only path to an outside system.

## Folder

```
system/kombuisco/integrations/
  jira/             links.md  fields.yaml  settings.yaml  conflicts/
  bitbucket/        links.md  fields.yaml  settings.yaml  conflicts/
  target-process/   links.md  fields.yaml  settings.yaml  conflicts/
  figma/            links.md  settings.yaml
```

- `settings.yaml` holds names only: `token_ref: JIRA_TOKEN`. Values come from the environment.
- `links.md` is a table: factory ID, system key, last factory revision sent, last system revision received.
- `fields.yaml` says who owns each field: `owner: factory | system`.
- The seed creates each folder with the empty files. No sample rows.

## Merge teammate

The merge teammate runs only on a conflict. Its rule is a confidence score. A status that only moved forward, or edits to non-overlapping text, merge automatically. Anything else becomes a conflict file with both versions and its proposal (confidence shown), and a Question in the Commons. It never merges code.

## Git sync

The Bitbucket service keeps repositories and pull requests in step. Teammates prepare branches in sandbox runners (K12). The service opens or updates the pull request through the write gate, posts gate results as comments, and records reviews and build status in the code record. Merge is a person's act (K12).

## Figma

Read-only in K06. It reads a file's frames and a FigJam board's boxes and arrows, to show the linked design item on the context card, to import a C4 context for a design item (K11), and to link prototype frames to stories (K10).

## Tests

Fake adapters for each system live in `test/fixtures/` (for example `atlassian.js`, `target-process.js`, `figma.js`). No test makes a real fetch. The write gate is tested with `DEVTOOLS_WRITES` unset, which must record every write in the outbox.
