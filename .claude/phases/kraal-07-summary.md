---
type: Phase Summary
title: 'Kraal K07: Clients, first slice (records as markdown, summary)'
description: 'The first slice of Kraal K07: the records client that opens a factory record as markdown and saves it back with its revision check, the markdown save on the Factory API, and the test that the client calls only the OpenAPI contract. The Chrome side panel and the VS Code extension are not started.'
tags: [kraal, phases, kraal-07-clients]
---

# Kraal K07: Clients, first slice (records as markdown, summary)

> **Built 2026-12-06 (two slices), waiting for the owner's review.** Spec: `.claude/specs/kraal-07-clients/`. Roadmap: `.claude/specs/kraal-roadmap.md` K07.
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

## Second slice: the VS Code file system (K07.6 in part, K07.8)

- **The file system** (`apps/kraal-client/vfs.js`, `FactoryFiles`). Three folders: `/products/<id>.md`,
  `/work-items/<id>.md` and `/teammates/<id>.md`. A folder lists every record, following the cursor (200 a page). A file
  opens as its markdown; a save is PATCH with the revision it was read at. Creating a record from the editor is refused
  (NoPermissions): records are made through the factory's routes. Its error classes are passed in, so it runs in Node.
- **The extension** (`apps/vscode/`, `extension.js` and `package.json`). It registers the `kraal:` file system, and two
  commands: "Kraal: Open a record" and "Kraal: Set factory token". The token is kept in VS Code's SecretStorage, and the
  address in the `kraal.url` setting. A stale save shows a dialog with Compare, Take theirs or Reapply mine; only Reapply
  mine saves, the other two refuse the save so VS Code keeps the file unsaved.
- **Checked:** `apps/vscode/extension.js` was loaded with a stubbed `vscode` module: the file system and both commands
  register. **Not checked:** it has not run inside VS Code. Run it in the Extension Development Host before relying on it.

## Tests

`test/kraal/client-records.test.js` (6 tests) and `test/kraal/client-vfs.test.js` (9 tests: paths, listing, reading, saving, stale save, not found, no create, no permission, contract routes): a story opens as its file; an edited body saves at the next revision; a
front matter change is saved as the field it names; a stale save is caught and offers the three resolutions; an id
change is refused as a problem; every mapped type is in the contract.

`node --test --test-force-exit test/kraal/*.test.js`: 111 pass.

## Not built yet

1. **Extension pages and the other side panel screens** (K07.3, and the screens of K07.5 that are not built). The side
   panel itself is built (see below).
2. **Context lookup on Jira, Bitbucket and Target Process pages** (K07.2, R2).
3. **Notifications** (K07.4, R3).
4. **The VS Code extension, the rest** (K07.6, K07.7): tree views (my work items, tasks, pull requests, teammates, Commons), the task and teammate commands, webviews, the status bar item and the activity-bar icon. The file system is built.
5. **Sign-in for the extension** (K03 browser sign-in). It uses a token you set by hand for now.
6. **The folder listing** does not yet follow pages for the `Compare` view; it reads the first 200 of each list.
7. **The Compare view** is a diff of the two texts in VS Code; the factory-side screen is not built.

## The Chrome side panel (the third slice, 2026-12-06)

- **The extension** is `apps/chrome-extension/`, renamed from `apps/edge`. It keeps one MV3 build for Chrome and Edge, and uses Kraal's names throughout.
- **The side panel** shows: whether Kraal answers (`GET /healthz`, no sign-in); who you are (`GET /v1/auth/me` with the
  portal session; a link to Kraal's sign-in when there is none); the gates waiting for you, oldest first, with a blocker
  when one applies (`GET /v1/approvals?mine=true`), and the "Needs you" count in the header; and the Jira issue you have
  open, read from the page.
- **Nothing is sent to Kraal from the page.** The Jira reader only reads. The chat stays off until Phase 14.
- **Not built:** the factory record linked to a Jira issue (K07.2). The Factory API has no lookup by an external key, so
  the panel says no record is linked. The approval gate card, the notifications (K07.4) and the extension pages (K07.3)
  are not built.
- **Tested:** `npm run test:chrome` loads the extension in Playwright's Chromium against a stand-in Kraal (10 checks). Not
  yet loaded in Edge, and not yet run against a live Kraal.

## The VS Code tree views (the fourth slice, 2026-12-06)

- **The view** is one Kraal view in the Explorer. Its sections: Waiting for me (the gates in the inbox), My work, Work items
  by type, Products, Teammates and Commons. A record opens through the `kraal:` file system, so it saves with the same
  revision check as before. A Commons channel opens its posts as an untitled, read-only document, never saved to the factory.
- **My work** is filtered in the extension, because the work-items list has no "mine" filter. It reads every work item
  and keeps those whose owner or assignee is the signed-in person.
- **A section that fails** shows one line in its own place, so the rest still show.
- **Not built:** pull requests waiting (the Factory API has no route for them yet), the task and teammate commands, and
  the webviews (K07.6). The status bar item and the activity-bar icon (K07.7) are not built either.
- **Tested:** `test/kraal/client-tree.test.js` (the reads, against a live Kraal) and `test/kraal/vscode-tree.test.js`
  (the view itself, with a stub `vscode`). Not yet run in VS Code's Extension Development Host.
