---
type: Design
title: 'Kombuis K07A: client follow-ups: design'
description: "How the K07 clients change: the studio switcher, the shared context card component, the quick capture message and the VS Code tree providers."
tags: [kombuisco, specs, kombuisco-07a-client-follow-ups]
---

# Kombuis K07A: client follow-ups: design

> **Status: spec written 2026-12-08, not started.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Changes by area

| Area | Change |
| --- | --- |
| `public/kombuisco/components/context-card.js` | New `kr-context-card`, built from the record and its gate. Copied into both extensions by `npm run clients:sync`. |
| `apps/kombuisco-client/` | Studio switcher state (the person's studio from `/v1/auth/session` roles); context lookup by key (K07); quick capture action. |
| `apps/chrome-extension/` | Side panel reads the studio queue; the Figma and Target Process context lookups; the badge count from `GET /v1/commons/posts?notify=me` and the approvals count. |
| `apps/vscode-extension/` | Five tree views registered in one `viewsContainers` entry (Kombuis); a status bar item; the command "Open test cases". |

## Data flow

The clients call the Factory API only. The studio queue, the context lookup (`GET /v1/work-items?external=<key>`), quick capture (`POST` of a feedback or idea record with the record's ID as a link) and the tree data are all API calls. No client keeps a copy of a record.

## Copies

The shared library and the context card are copied, never imported across folders, because an extension cannot load files from outside its folder. `npm run clients:sync` copies them; a test fails on a stale copy (K07).

## Verification

Edge loads the Chrome build from `apps/chrome-extension/`. VS Code runs the extension in the Extension Development Host, with a factory started by `npm run dev`.
