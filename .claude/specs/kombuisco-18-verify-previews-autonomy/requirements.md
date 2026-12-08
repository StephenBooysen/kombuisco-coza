---
type: Requirements
title: 'Kombuis K18: Verify, repair, previews, QA and autonomy: requirements'
description: Verify and repair before human review, live previews and agent-driven app QA, shadow mode for automated approvers, and the per-action risk analyzer.
tags: [kombuisco, specs, kombuisco-18-verify-previews-autonomy]
---

# Kombuis K18: Verify, repair, previews, QA and autonomy: requirements

> **Status: spec written 2026-12-08, not started.** Roadmap K18. Merges the earlier phases for verification (K14), previews and QA (K15) and autonomy and risk (K16). Sources: `../../steering/kombuisco-security-and-gaps.md` (ranks 1 to 4 and "5 to 12 in brief"); `../../steering/kombuisco-build-studio.md`; `../../steering/kombuisco-ops-studio.md` (rollback thresholds).

Goal: a person sees work that has already been checked, can preview it running, and autonomy grows only as far as the evidence allows. Nothing here lets a teammate merge or approve (D10).

## R1. Verify and repair

1. BEFORE a pull request reaches human review, THE factory SHALL run the verify station: unit, contract, end-to-end and lint checks, with the results on the evidence pack.
2. A FAILED check SHALL send the run to the repair station, where a coding teammate fixes it, up to a set number of attempts. After the last attempt the run waits for a person.
3. THE repair station's changes SHALL be shown as a separate commit, so a person can see what was fixed.

## R2. Live previews

1. EACH pull request SHALL get a preview environment on the infrastructure accelerator (K13), with a link on the pull request and on the screen.
2. A preview SHALL be removed after its pull request merges or closes.

## R3. Agent-driven app QA

1. A QA teammate SHALL run the preview in a sandbox, follow the acceptance criteria, and record what it did and saw (steps, screenshots, failures).
2. Its findings SHALL become test cases or defects (K12), linked to the story.

## R4. Shadow mode

1. AN AUTOMATED APPROVER MAY POST VERDICTS BUT NEVER APPROVE. Its verdicts SHALL be compared with the people's decisions on the same items.
2. ONCE ITS VERDICTS MATCH THE PEOPLE'S for a set number of items and a set rate, the gate owner MAY promote it to suggest a route, never to approve.

## R5. Per-action risk analyzer

1. EVERY tool call a teammate makes SHALL be rated Low, Medium, High or Unknown, by deterministic rules first and then by a model for what the rules do not cover.
2. A High or Unknown action SHALL wait for a person's confirmation before it runs.

## R6. Autonomy levels

1. THE autonomy level of a teammate SHALL say which actions it may take alone. L3 auto-merge is removed (K05.6, D10): no level lets a teammate merge.
2. A level change SHALL be a decision by the owner, audited.

## R7. Budgets for QA

1. Preview, QA and repair runs SHALL count against the teammate's and the product's budgets (K16).

## R8. Later items

1. The ranked features 5 to 12 not listed here are in K20.
