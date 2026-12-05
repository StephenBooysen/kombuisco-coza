---
type: Design
title: 'Kraal K07 — Clients: Chrome extension and VS Code extension: design'
description: How the two clients share the components and the API, and how context, notifications and the virtual file system work.
tags: [kraal, specs, kraal-07-clients]
---

# Kraal K07 — Clients: Chrome extension and VS Code extension: design

> **Status: spec written 2026-12-05.** Requirements in `requirements.md`; tasks in `tasks.md`.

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

## Context lookup

The content script reads the issue or pull request key from the page and asks the API for the linked record (`GET /v1/work-items?external=WOS-311`).
The side panel shows the record; no page content leaves the browser except that key.

## Virtual file system (VS Code)

A `kraal:` file system provider lists records by path (`products/picking/epics/EP-042.md`). Reads return the markdown; writes send
`PATCH` with the `ETag` the file was read with. A 409 opens the merge view with the person's version and the current one.

## Notifications

The extension polls the event stream (K02) through the SSE endpoint when open, and falls back to the Chrome alarms API when the side
panel is closed. Notifications name the record and the person, never the content of a private thread.

## Retirement

`apps/edge` is renamed rather than replaced, so its manifest, icons and tests move with it. `apps/electron` and `apps/msteams` are
handled under D3 in K17.
