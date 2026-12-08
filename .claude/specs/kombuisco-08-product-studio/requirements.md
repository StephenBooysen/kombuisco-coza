---
type: Requirements
title: 'KombuisCo K08 — Product Studio: requirements'
description: 'The requirements for Product Studio: strategy, feedback, ideas, prioritisation, roadmap, releases, epics and specs, UX, and the product package gate.'
tags: [kombuisco, specs, kombuisco-08-product-studio]
---

# KombuisCo K08 — Product Studio: requirements

> **Status: spec written 2026-12-05, not started.** Roadmap item K08 in `../kombuisco-roadmap.md`. Sources:
> `../../steering/kombuisco-product-studio.md` (functional requirements §Strategy to §Integration); `../../steering/kombuisco-product-studio-ux.md`
> (UX process and artifacts); `../../steering/design/KOMBUISCO-DESIGN-BRIEF.md` §9.3 (screens) and §10 (flows 1 and 7).

Goal: an idea becomes an approved product package (the epic's PRD, stories, UX and design-system changes) that the Design studio
can take. Today the Product app (`src/apps/product/`) already has ideas, feedback, roadmap, releases, objectives and the public ideas page
(Phases 5, 17, 25a, 25b); this phase brings it onto the KombuisCo model, the components and the approval gate.

## R1 — Strategy

1. STRATEGY SHALL hold a vision, goals with key results shown as progress meters, and initiatives with owner and story progress.
2. EPICS SHALL roll up to goals and initiatives as chips.

## R2 — Feedback

1. FEEDBACK SHALL come from portal, email, Teams, Slack, support and sales, each with its source icon.
2. EACH item SHALL have a customer importance (Critical customer, Important, Nice to have) and a status (New, Triaged, Linked).
3. A HIGHLIGHT SHALL link to an idea or feature.

## R3 — Ideas and prioritisation

1. IDEAS SHALL carry votes, a RICE score, a status (Promoted, Under review, Possible duplicate, Planned) and a next step.
2. A TEAMMATE SHALL flag a likely duplicate, shown as an info note with a merge action.
3. PRIORITISATION SHALL rank features by a scorecard whose drivers are shown as columns, with a "Why first" panel that shows the formula.
4. A MANUAL rank SHALL ask why.

## R4 — Roadmap and releases

1. THE roadmap SHALL offer Now, Next and Later, timeline and strategy views, with swimlanes by initiative.
2. RELEASES SHALL show a capacity meter; over capacity SHALL turn danger and say how far over.

## R5 — Epics and specs

1. AN EPIC SHALL hold PRD sections (problem, goals, non-goals, risks), stories with acceptance criteria, UX links and a traceability chain
   from feedback to release.
2. THE definition of ready SHALL show its checks, for example "6 of 6".
3. A LIVE banner SHALL show what a teammate is drafting, and a teammate's draft SHALL be a proposal until a person accepts it.

## R6 — UX

1. UX SHALL offer flows (with decision gateways and comment pins), prototypes (with device toggles and numbered comments), a design system
   with change proposals, and accessibility and research with the WCAG 2.2 AA review table.
2. UX ARTIFACTS SHALL be part of the one product package. UI/UX is not a separate handover.

## R7 — The product package gate

1. THE product package SHALL be approved through the K05 gate, by the item's named approver, before Design receives it.
2. ONE combined package SHALL be handed to Design: PRD, epics, stories, UX flows, prototypes and design-system changes.

## R8 — Public ideas portal

1. THE customer ideas page SHALL need no sign-in and SHALL use the KombuisCo look (per D8).
2. A customer SHALL see only what the portal shows; internal notes SHALL never reach it.

## R9 — Closing the loop

1. WHEN an idea ships, or a feedback item is linked to a release, the people who gave feedback SHALL be notified (Phase 25a, through the notification service).
