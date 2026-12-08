---
type: Requirements
title: 'KombuisCo K05 — Approvals, gates and assigned approvers: requirements'
description: The requirements for the four approval gates, approvers named per work item, delegation, and people-only merge.
tags: [kombuisco, specs, kombuisco-05-approvals-and-gates]
---

# KombuisCo K05 — Approvals, gates and assigned approvers: requirements

> **Status: built 2026-12-06, waiting for the owner's review.** Summary: `.claude/phases/kombuisco-05-summary.md`. Spec written 2026-12-05. Roadmap item K05 in `../kombuisco-roadmap.md`. Sources:
> `../../steering/kombuisco-architecture.md` (A5, "Handover approvals"); `../../steering/kombuisco-application-architecture.md`
> ("Roles and approvers"); `../../steering/design/KOMBUISCO-DESIGN-BRIEF.md` §9.2 (Approvals inbox), §9.8 (four gates), §11 (gate shape).

Goal: nothing crosses a team boundary or reaches production without the approver named on that work item. Agents work
up to the gate and stop there.

## R1 — Named approvers

1. EVERY work item SHALL name its approvers in its front matter, each holding the Approver role (K03).
2. THE default role of each handover SHALL be a suggestion only; the named person decides.
3. AN approval SHALL be refused from anyone not named on the item.

## R2 — The four gates

1. THE gates SHALL be product-package, design-package, build-package and go-live.
2. EACH gate SHALL be a record `gates/<id>.md` with contents, checks (each marked must-pass or not), votes, route, requested by,
   requested at, and target hours (shape as in brief §11).
3. THE gate SHALL show its states: review, send-back, approved, sent-back, blocked.

## R3 — Blocked approvals

1. AN approval SHALL be disabled when a must-pass check fails or an upstream record is not accepted (for example an ADR), and
   the reason SHALL be shown in words: "Can't approve until ADR-020 is accepted".
2. A SEND-BACK SHALL require a reason, which is posted to the record's Commons thread (K04).

## R4 — Delegation

1. A person MAY delegate their approvals while away. The delegation, its dates and its delegate SHALL be recorded and shown.
2. A delegate SHALL hold the Approver role.

## R5 — People merge

1. TEAMMATES SHALL NEVER merge or approve. The Merge button SHALL NOT exist for a teammate.
2. TODAY'S autonomy level L3 auto-merge SHALL be removed (D10).

## R6 — Go-live

1. A GO-LIVE approval SHALL need two approvers, one of them the item's assigned approver.

## R7 — Inbox

1. THE approvals inbox SHALL list everything waiting for the person, oldest first, with studio filters, saved views
   ("Mine, oldest first", "Over target", "Gates only") and List or Board.
2. EACH row SHALL show the wait, the gate, the item, what it is blocked behind, the approvers' votes and the cost.
