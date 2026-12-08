---
type: Design
title: 'KombuisCo K07 — Clients: Chrome extension and VS Code extension: design'
description: How the two clients share the components and the API, and how context, notifications and the virtual file system work.
tags: [kombuisco, specs, kombuisco-07-clients]
---

# KombuisCo K07 — Clients: Chrome extension and VS Code extension: design

> **Status: spec written 2026-12-05; built 2026-12-07, waiting for the owner's review.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Shape

Both clients are thin. All logic and data stay behind the factory API (APP-2). The web components come from K01 and render inside
the side panel, a full extension page and a VS Code webview. Edge's existing side panel (`apps/edge/sidepanel/`) and its
Jira reader (`apps/edge/content/jira.js`) are the starting point for the Chrome build.

```mermaid
flowchart LR
  subgraph Chrome
    SP[Side panel] --> EP[Extension pages]
    CS[Content script on Jira, Bitbucket, Target Process] --> SP
  end
  subgraph VS Code
    TV[Tree views] --> WV[Webviews]
    VFS[Virtual file system] --> WV
  end
  SP --> API[Factory API /v1]
  EP --> API
  WV --> API
  VFS --> API
```

## Shared code

Both clients use one library, `apps/kombuisco-client/`: `records.js` (a record as markdown, the revision check), `vfs.js` (the
editor's file system), `tree.js` (the VS Code view's reads), `actions.js` (the lookup, the link, the task commands, posting,
votes, sign-in), `notify.js` (what to notify) and `views.js` (API records to the K01 components' data). An extension
cannot load files from outside its own folder, so `npm run clients:sync` copies `public/kombuisco/` and `apps/kombuisco-client/`
into `apps/chrome-extension/` and `apps/vscode-extension/media/`; a test fails when a copy differs from its source. The
sources are the truth: a copy is never edited.

## Context lookup

The content script (`content/context.js`) reads the item's key from the page and the panel asks the API for the linked
record: `GET /v1/work-items?external=<key>`. Keys are stored in the work item's `external` list, in one form per system:
a Jira key (`DEL-311`), a Bitbucket pull request (`bitbucket:acme/checkout-web#42`) or a Target Process card (`tp:1234`);
the lookup also matches a work item's `pull_request.key` and ignores case. No page content leaves the browser except
that key. With no record linked, the panel offers to link one: the person names a work item and the key is added to its
`external` list (a PATCH with `If-Match`).

## Virtual file system (VS Code)

A `kombuisco:` file system provider lists records in four flat folders: `products/`, `work-items/`, `teammates/` and
`artifacts/` (`kombuisco:/work-items/ST-311.md`). Reads return the markdown; writes send `PATCH` with the `ETag` the file was
read with. A 409 offers Compare (the merge view with the person's version and the current one), Take theirs or Reapply
mine; nothing is overwritten unless the person chooses Reapply mine.

## VS Code commands and webviews

The tree's context menu carries the commands: pick up a task (assignee: the caller, status in progress), hand it to a
coding teammate (an active Build-studio teammate; the assignee changes and a handover records who handed it), take it
back (a handover back), open the technical design (the epic's `design` artifact naming the item or its story) and post
to the Commons (the record's own channel, made the first time). `GET /v1/work-items?review=me` lists the pull requests
waiting for the person and `assignee=me` their tasks. The webviews (approvals, run detail) hold no token: the extension
reads the API and posts ready data; a vote comes back as a message and goes to the API. The status bar shows the mark
and the count waiting; VS Code's status bar draws only font glyphs, so `scripts/make-vscode-icon-font.js` builds a
one-glyph font from the mark's shapes.

## Notifications

The service worker checks every minute (`chrome.alarms`), and the side panel, while open, listens to the event stream
(`GET /v1/events`, SSE) and asks for a check when a record changes. A check reads the gates waiting for the person
(`GET /v1/approvals?mine=true`) and the posts addressed to them (`GET /v1/commons/posts?notify=me&since=…`, posts whose
`notify` or `mentions` name them, in channels they may see). The first check after install only records what is there.
Notifications name the record and the person, never the content of a post.

## Sign-in

The Chrome extension sends the person's KombuisCo session cookie and holds no token. The VS Code extension signs in through
K03 (`POST /v1/auth/session` with the factory's local accounts while `auth.yaml` allows them) and keeps the factory
token and its refresh token in SecretStorage; an expired token is refreshed once (`POST /v1/auth/refresh`).

## Retirement

`apps/edge` was renamed to `apps/chrome-extension` rather than replaced, so its manifest, icons and tests moved with it.
`apps/electron` and `apps/msteams` are removed under D3 in K17.
