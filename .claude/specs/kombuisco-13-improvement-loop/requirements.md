---
type: Requirements
title: 'KombuisCo K13 — Factory Improvement loop: requirements'
description: 'The requirements for the Factory Improvement loop: rubric scoring of sampled runs, batched failure analysis, and proposals to teammates'' skills and settings that a human owner approves.'
tags: [kombuisco, specs, kombuisco-13-improvement-loop]
---

# KombuisCo K13 — Factory Improvement loop: requirements

> **Status: spec written 2026-12-05, not started.** Roadmap item K13, rank 2 of the first release. Sources:
> `../../steering/kombuisco-security-and-gaps.md` (ranks 2 and 9; "Self-improvement loop"); `../../steering/kombuisco-architecture.md` ("Factory Improvement loop").

Goal: the factory learns from its own runs, but a teammate's skills and settings change only when that teammate's human owner approves a
written proposal with its evidence.

## R1 — Sampling and scoring

1. ABOUT 25 percent of runs SHALL be sampled for scoring, plus every run that failed.
2. EACH sampled run SHALL be scored against rubric scorers: code quality, efficiency, verbosity, task compliance and procedure compliance.
3. SCORES SHALL be stored on the run file and never edited after the fact.

## R2 — Analysis

1. FAILURES SHALL be batched every few hours, and each batch SHALL be analysed for root causes in the run traces.
2. A ROOT CAUSE SHALL cite the trace lines it rests on.

## R3 — Proposals

1. A PROPOSAL SHALL be a markdown change request to one teammate's skill file or settings, with evidence, the expected effect and the risk.
2. A PROPOSAL SHALL be approved by that teammate's human owner. A teammate SHALL NOT approve a proposal, including its own.
3. A PROPOSAL SHALL NOT change a Security teammate's skills or memory (K12 independence).
4. AN APPROVED PROPOSAL SHALL change only the file it names.

## R4 — Signals

1. APPROVAL OUTCOMES at every gate SHALL be a scoring signal (accepted, sent back, with the reason).

## R5 — Visibility

1. PROPOSALS SHALL appear on the teammate's profile and in the approvals inbox (K05 R7).
