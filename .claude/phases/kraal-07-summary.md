---
type: Phase Summary
title: 'Kraal K07: Clients, first slice (records as markdown, summary)'
description: 'The first slice of Kraal K07: the records client that opens a factory record as markdown and saves it back with its revision check, the markdown save on the Factory API, and the test that the client calls only the OpenAPI contract. The Chrome side panel and the VS Code extension are not started.'
tags: [kraal, phases, kraal-07-clients]
---

# Kraal K07: Clients, first slice (records as markdown, summary)

> **Built 2026-12-06, waiting for the owner's review.** Spec: `.claude/specs/kraal-07-clients/`. Roadmap: `.claude/specs/kraal-roadmap.md` K07.
> The owner chose to focus on the local folder first, so this slice is the file-facing part of K07. K06 (git sync) is deferred.

## What was built

- **Saving a record as markdown** (`src/kraal/api/records.js`, `routes.js`, `http.js`). `PATCH /v1/<resource>/{id}` accepts
  `Content-Type: text/markdown`. The body is the whole file, front matter and body: the fields the file drops are removed,
  the fields it has are set, and the revision check (`If-Match`) and the read-only rules apply as for any PATCH. The
  contract documents it (K07.8).
- **The records client** (`apps/kraal-client/records.js`). It has three functions and a resolver:
  - `openRecord` reads a record as markdown, with its ETag.
  - `saveRecord` saves the markdown with If-Match. A stale revision throws `StaleRevision` with the text the folder holds now.
  - `resolveStale` offers the three ways out from brief §7: `takeTheirs`, `reapplyMine`, and `compare`.
  - It uses only `/v1` paths, and holds no secret: the caller passes a token from K03.
- **The contract check** (K07.9). A test reads the OpenAPI file and confirms every record type the client maps has its
  `/<resource>/{id}` route.

## Tests

`test/kraal/client-records.test.js` (6 tests): a story opens as its file; an edited body saves at the next revision; a
front matter change is saved as the field it names; a stale save is caught and offers the three resolutions; an id
change is refused as a problem; every mapped type is in the contract.

`node --test --test-force-exit test/kraal/*.test.js`: 102 pass.

## Not built yet

1. **The Chrome side panel and extension pages** (K07.1 to K07.5). The Edge extension is not renamed or rebuilt, and its
   Jira reader is still NooblyJS.
2. **Context lookup on Jira, Bitbucket and Target Process pages** (K07.2, R2).
3. **Notifications** (K07.4, R3).
4. **The VS Code extension** (K07.6, K07.7): tree views, commands, webviews, status bar and activity-bar icon. The
   records client is the file layer it will use; the `kraal:` file system provider itself is not written.
5. **The Compare view** is a diff of the two texts; the screen is not built.
