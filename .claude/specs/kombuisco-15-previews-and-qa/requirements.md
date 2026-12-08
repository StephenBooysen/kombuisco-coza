---
type: Requirements
title: 'KombuisCo K15 — Live previews and agent-driven app QA: requirements'
description: The requirements for a preview per change at the build gate, and agent-driven QA on the running preview.
tags: [kombuisco, specs, kombuisco-15-previews-and-qa]
---

# KombuisCo K15 — Live previews and agent-driven app QA: requirements

> **Status: spec written 2026-12-05, not started.** Roadmap item K15, rank 4 of the first release. Sources:
> `../../steering/kombuisco-security-and-gaps.md` (rank 4, "Live previews and agent-driven app QA"); `../../steering/kombuisco-build-studio.md`;
> `../../steering/kombuisco-product-studio-ux.md` (prototypes checked against the running app).

Goal: an approver clicks a running change instead of reading a diff, and the factory checks the running app before a person does.

## R1 — Preview

1. EACH pull request SHALL get a preview environment from Infrastructure, and SHALL be destroyed when it merges or closes.
2. THE BUILD gate SHALL show the preview link beside the evidence pack.

## R2 — QA

1. AN AGENT SHALL run user-facing checks on the preview: the acceptance criteria of the stories in the pull request, written as steps.
2. RESULTS SHALL be attached to the pull request as evidence, each step with a pass, fail or could-not-run status and a screenshot where taken.
3. A FAILED STEP SHALL go to the coding teammate as a repair (K14), not directly to a person.

## R3 — UX prototypes

1. A UX PROTOTYPE SHALL be checked against the running app: each screen in the prototype SHALL be compared with the matching preview screen, and differences listed.

## R4 — Limits

1. QA SHALL run only against the preview's scope (K12 scope file), never production.
2. A QA run SHALL have a time and cost budget, and stop when it is spent.
