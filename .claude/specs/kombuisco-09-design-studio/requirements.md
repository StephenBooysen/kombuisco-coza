---
type: Requirements
title: 'KombuisCo K09 — Design Studio: requirements'
description: 'The requirements for Design Studio: design work items, business requirements, solution architecture, system design, contracts, ADRs, quality and threats, and the design package gate.'
tags: [kombuisco, specs, kombuisco-09-design-studio]
---

# KombuisCo K09 — Design Studio: requirements

> **Status: spec written 2026-12-05, not started.** Roadmap item K09 in `../kombuisco-roadmap.md`. Sources:
> `../../steering/kombuisco-design-studio.md` (functional requirements, artifacts, teammates); `../../steering/design/KOMBUISCO-DESIGN-BRIEF.md`
> §9.4 (screens) and §10 (flow 2); `../../steering/kombuisco-security-and-gaps.md` (Security hands its threat model back).
> Today the Design app (`src/apps/design/`) covers business requirements, solution architecture and stories (Phase 16c).

Goal: the approved product package becomes a design package (business requirements, solution, ADRs, contracts, NFRs and threats) that
Build can take, and the gate cannot open while a decision it depends on is open.

## R1 — Work item

1. A DESIGN WORK ITEM SHALL be created from an approved product package, and SHALL show an intake checklist with pass, in-progress
   and not-started items.
2. OPEN QUESTIONS SHALL be Commons questions, with a Reply and an Ask Product action.

## R2 — Analysis

1. BUSINESS REQUIREMENTS SHALL be traceable to the epic's problem and goals.
2. SOLUTION ARCHITECTURE SHALL show options, a chosen option and its C4 views.
3. SYSTEM DESIGN and TECHNICAL REQUIREMENTS SHALL be recorded as records linked to the solution.

## R3 — Contracts

1. API contracts SHALL be OpenAPI 3.1 and event contracts AsyncAPI, validated on save; a contract viewer SHALL show them.

## R4 — Decisions

1. EACH decision SHALL be an ADR with a status (proposed, accepted, superseded).
2. A DESIGN GATE SHALL be blocked while any ADR it depends on is not accepted; the block SHALL name the ADR (K05 R3).

## R5 — Quality and threats

1. NON-FUNCTIONAL requirements SHALL be recorded with a measure and a source.
2. THE THREAT MODEL SHALL be requested from Security (K12), which builds its own; the design SHALL record the gaps Security reports.

## R6 — The design package gate

1. THE design package SHALL be approved through K05 by the item's named approver, and handed to Build only after approval.
2. SEND-BACK SHALL carry a reason, posted to the item's thread.
