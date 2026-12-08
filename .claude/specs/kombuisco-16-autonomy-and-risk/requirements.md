---
type: Requirements
title: 'KombuisCo K16 — Autonomy, shadow mode and the risk analyzer: requirements'
description: The requirements for shadow mode with graduated autonomy, and the per-action risk analyzer for tool calls.
tags: [kombuisco, specs, kombuisco-16-autonomy-and-risk]
---

# KombuisCo K16 — Autonomy, shadow mode and the risk analyzer: requirements

> **Status: spec written 2026-12-05, not started.** Roadmap item K16, ranks 5 and 6 (after the first four ranks). Sources:
> `../../steering/kombuisco-security-and-gaps.md` (ranks 5 and 6, "in brief"); `../../steering/kombuisco-architecture.md` (Policy and Guardrails).
> Today: autonomy levels L0 to L3 in `src/apps/factory/src/services/humans/autonomy.js`.

Goal: more autonomy only where it has been shown to match people's judgement, and every risky tool call waits for a person.

## R1 — Shadow mode

1. AN AUTOMATED APPROVER SHALL post its verdict on a gate without approving it.
2. ITS VERDICTS SHALL be compared with the named approver's decisions for the period set in its configuration.
3. ONLY the gate owner SHALL promote a shadow approver to act, and the promotion SHALL be recorded. It SHALL NOT approve a gate that needs two people (go-live).

## R2 — Risk analyzer

1. EVERY tool call SHALL be rated Low, Medium, High or Unknown by deterministic pattern rules first, and by a model only where the rules say Medium or Unknown.
2. A HIGH or UNKNOWN call SHALL wait for confirmation from a person with the Engineer role or above.
3. THE rating and the confirmation SHALL be in the audit log.

## R3 — Limits

1. NO RATING SHALL let a teammate approve, merge or change a role (K03, K05).
2. A RISK rule set SHALL be versioned config, reviewed like any other.
