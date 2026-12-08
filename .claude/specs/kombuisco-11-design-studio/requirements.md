---
type: Requirements
title: 'Kombuis K11: Design Studio: requirements'
description: Design work items, business requirements, solution architecture, system design, contracts, the ADR register, quality and threats, and the design package gate.
tags: [kombuisco, specs, kombuisco-11-design-studio]
---

# Kombuis K11: Design Studio: requirements

> **Status: spec written 2026-12-08, not started.** Roadmap K11. Sources: `../../steering/kombuisco-design-studio.md`; `../../steering/design/gap.md` §6 (D-01 to D-08); design artboards `D-WorkItem`, `D-BusinessReq`, `D-SolutionArch`, `D-SystemDesign`, `D-Contracts`, `D-ADRs`, `D-TechReqs`, `GateDesign`. Owner rule: screens read from the data folder.

Goal: the design package is built in the factory, from an approved product package, with the architecture, contracts and decisions recorded as records that gate the build.

## R1. Design work item

1. A DESIGN WORK ITEM SHALL be created from an approved product package. It SHALL show an intake checklist (product package linked, systems affected, early-look advice reviewed, open questions answered, integration owners notified), open questions, and the early-look advice already given.
2. A person SHALL ask Product a question from the work item, and the answer SHALL return to the item's Commons channel.
3. THE work item SHALL show its owner (an architect), its approvers and its teammates with state and cost.

## R2. Business requirements

1. THE screen SHALL hold a process diagram (BPMN, drawn by a teammate or a person from the product package), business rules with IDs (for example BR-07), a glossary, and the requirements specification.
2. EACH business rule SHALL link to the stories it governs. A rule with no story SHALL be flagged.

## R3. Solution architecture

1. THE screen SHALL follow arc42: sections 1 to 12 (introduction and goals, constraints, context and scope, solution strategy, building blocks, runtime view, deployment, crosscutting concepts, decisions, quality, risks, glossary).
2. THE C4 context and container views SHALL be rendered from text (Structurizr DSL) and SHALL show the source.
3. AN OPTIONS ANALYSIS SHALL compare options on fit, cost and risk, with the chosen option linked to its ADR.

## R4. System design

1. FOR each affected system, the screen SHALL hold component designs, the data model (fields and types), and runtime views (sequence of calls).
2. A view SHALL be filterable by system.

## R5. Contracts

1. THE contracts screen SHALL show OpenAPI and AsyncAPI documents for each system, with the diff against the last version (added, changed, removed, breaking).
2. EACH contract SHALL list its consumers and whether each has acknowledged the change. A breaking change SHALL block the design gate until each affected consumer acknowledges it or the removal is deprecated for one release.
3. A person SHALL notify consumers from the screen; the notice is posted to each consumer's Commons channel.

## R6. Decisions (ADRs)

1. THE ADR register SHALL use MADR. Each decision SHALL have a status (Proposed, Accepted, Superseded), an owner, a context, options, the decision, and its consequences.
2. A person SHALL accept, supersede or comment on a decision. A proposed decision SHALL block a design gate that requires it.

## R7. Quality and threats

1. QUALITY SCENARIOS SHALL have an attribute (performance, availability, usability, security), a scenario, a measure and a verification method. Each SHALL link to the test that verifies it.
2. THREATS SHALL be a STRIDE model: each threat has a mitigation, and a mitigation SHALL link to a task. A threat with no mitigation SHALL be flagged.

## R8. Design package gate

1. THE design package gate SHALL use the K05 approval gate. Its checks SHALL include: all ADRs accepted; contracts acknowledged by consumers; a mitigation for every threat; the traceability to the approved product package; quality scenarios each with a verification method; reviewer findings resolved.
2. THE Architecture Reviewer teammate's findings SHALL show in the gate, each with its status.
3. Approve SHALL be disabled while a must-pass check fails, and the screen SHALL say which one.

## R9. Data

1. Every record above SHALL live in `design/` (as markdown with front matter), through the store library. Screens SHALL read them from the API. The seed creates the empty folders only.
