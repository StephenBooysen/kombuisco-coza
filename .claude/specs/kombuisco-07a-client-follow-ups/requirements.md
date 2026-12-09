---
type: Requirements
title: 'Kombuis K07A: client follow-ups: requirements'
description: "The changes to the Chrome and VS Code clients that the final design needs after K07 is reviewed: one side panel per studio, the context card, quick capture, the VS Code tree views and status bar."
tags: [kombuisco, specs, kombuisco-07a-client-follow-ups]
---

# Kombuis K07A: client follow-ups: requirements

> **Status: spec written 2026-12-08, not started.** Follows K07 (`../kombuisco-07-clients/`), which is waiting for the owner's review. Sources: `../../steering/design-gap.md` §13 (X-01 to X-09); `../../steering/kombuisco-application-architecture.md` (Clients); decision G1 (one Chrome extension, 2026-12-08).

Goal: close the gaps between the built clients and the final design, without a second Chrome extension.

## R1. One Chrome extension, per-studio side panel

1. THE Chrome (and Edge) extension SHALL remain one Manifest V3 build (decision G1).
2. THE side panel SHALL show the queue of the studio that the person works in (Product, Design, Build, Ops, Security), chosen from the person's roles and a switcher. Each studio's queue and actions come from the API.
3. THE side panel SHALL show "Needs you" for all studios the person may approve in, with the compact gate card.

## R2. Context card

1. THE clients SHALL have a `kr-context-card` component in the K01 library, and K07 SHALL use it.
2. ON a Jira issue, a Bitbucket pull request, a Target Process card or a Figma file, the side panel SHALL show the linked factory record at the top: status, gate, approvers, teammates working on it, and the Commons thread.
3. WITH no linked record, it SHALL say so and offer "Link to a factory record" and "Create a record from this page".

## R3. Quick capture

1. A person SHALL select text on a page and save it as feedback or as an idea, linked to the current record.
2. The saved item SHALL appear in the Product Studio feedback inbox (K10).

## R4. VS Code tree views

1. The activity-bar container SHALL be named Kombuis and SHALL hold five tree views: My work, Tasks, Pull requests to review, Teammates and Commons channels.
2. Each tree SHALL read its items from the Factory API and show an empty state with who fills it.
3. The command "Open test cases" SHALL be added to the commands in K07.

## R5. VS Code status bar

1. The status bar item SHALL show the current task, the teammate running on it, and the cost so far. Clicking it SHALL open run detail.

## R6. Notifications and badge

1. The toolbar badge SHALL show the number of items that need the person.
2. The five notification events of the design (approval waiting, blocker raised, reply to me, go-live approved, incident opened) SHALL each offer the next step.

## R7. Figma

1. On a Figma file the side panel SHALL show the linked design item (K11) or offer to link one, read through the Figma service (K06).

## R8. Data and copy

1. Every list and every label that is data SHALL come from the API. No client SHALL hardcode a record, a name or sample content (owner rule, 2026-12-08). The K07 client scan SHALL be extended to fail on a sample name.
2. The product name SHALL be read from the brand (Kombuis).

## R9. Verification

1. The Chrome extension SHALL be loaded in Edge, and the VS Code extension run in the Extension Development Host. Both were open items in K07.
