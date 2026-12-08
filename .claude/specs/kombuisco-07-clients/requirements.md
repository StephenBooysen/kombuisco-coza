---
type: Requirements
title: 'KombuisCo K07 — Clients: Chrome extension and VS Code extension: requirements'
description: The requirements for the Chrome extension (also Edge) and the VS Code extension, both thin clients on the factory API.
tags: [kombuisco, specs, kombuisco-07-clients]
---

# KombuisCo K07 — Clients: Chrome extension and VS Code extension: requirements

> **Status: spec written 2026-12-05; built 2026-12-07, waiting for the owner's review.** Roadmap item K07 in `../kombuisco-roadmap.md`. D3 decided: Electron and the Teams app are removed (K17). Sources:
> `../../steering/kombuisco-application-architecture.md` ("Clients", APP-3); `../../steering/design/KOMBUISCO-DESIGN-BRIEF.md` §2, §6
> (Side panel, VS Code), §9.12, §9.13; `../../steering/kombuisco-ui-brief.md` ("Extension surfaces").

Goal: a person works from the browser or from the editor, and both clients use only the factory API and the K01 components.
Today `apps/edge` is a Manifest V3 side panel for Edge with a Jira reader, named NooblyJS; there is no VS Code extension.

## R1 — Chrome extension

1. ONE Manifest V3 build SHALL run in Chrome and Edge, renamed from `apps/edge`.
2. THE side panel SHALL be the main surface, 360 to 420 px, with a header of 44 px: mark, "KombuisCo", search, Needs you count,
   open full tab, user avatar.
3. THE full-tab pages SHALL cover roadmap, approvals inbox, Commons and teammate management.

## R2 — Context

1. ON a Jira issue, a Bitbucket pull request or a Target Process card, the side panel SHALL show the linked factory record, its
   gate, its approvals, its Commons thread and teammate activity.
2. WITH no linked record, it SHALL say so and offer to link one.

## R3 — Notifications

1. THE extension SHALL notify the person of approvals waiting, blockers and replies addressed to them.

## R4 — VS Code extension

1. TREE VIEWS SHALL cover my work items, tasks, pull requests waiting for review, teammates and Commons channels.
2. COMMANDS SHALL cover picking up a task, handing it to a coding teammate, taking it back, opening the technical design and posting
   to the Commons.
3. WEBVIEWS SHALL build run detail and approvals from the same components.
4. A STATUS BAR item and an activity-bar icon SHALL use the one-colour mark.

## R5 — Editing records

1. FACTORY records SHALL open as markdown in the editor through a virtual file system backed by the API.
2. A SAVE SHALL carry `If-Match`; a stale revision SHALL be shown with the Compare or Take theirs and reapply mine choice (brief §7).

## R6 — API only

1. BOTH clients SHALL call only the OpenAPI contract of K02. No client SHALL use a private route.
2. NEITHER client SHALL hold a secret; each SHALL sign in through K03.
