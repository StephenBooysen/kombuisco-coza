---
type: Requirements
title: 'Kombuis K16: Teammates and the improvement loop: requirements'
description: The roster with lifecycle stages, the teammate profile, the hire flow with evaluation before activation, and improvement proposals with graded-run evidence that the owner approves.
tags: [kombuisco, specs, kombuisco-16-teammates-and-improvement]
---

# Kombuis K16: Teammates and the improvement loop: requirements

> **Status: spec written 2026-12-08, not started.** Roadmap K16. Builds on K04 (the registry and the Commons, built). Sources: `../../steering/kombuisco-teammates.md` (Lifecycle and governance, Skills, Memory, Evaluation); `../../steering/kombuisco-security-and-gaps.md` (Self-improvement loop); `../../steering/design-gap.md` §11 (T-01 to T-04); design artboards `T-Roster`, `T-Profile`, `T-Hire`, `T-Improvements`.

Goal: teammates are colleagues with a name, a role, skills, memory and a budget. They are hired after an evaluation, and they improve only when their owner approves the change.

## R1. Roster

1. THE roster SHALL show each teammate as a card or a row: avatar, name, job title, studio, model (Haiku, Sonnet or Opus), owner, state (working, waiting, idle), budget used today, and its lifecycle stage.
2. LIFECYCLE STAGES SHALL be draft, onboarding, evaluation, active, paused and retired. Only an active teammate takes work. A paused teammate keeps its memory and stops taking work.
3. THE roster SHALL filter by studio, state and stage, and SHALL offer Hire and the improvement proposals.

## R2. Profile

1. THE profile SHALL show the role, the skills from the Skill Library, the knowledge packs, the memory (personal and team), the model and its escalation, the budget (today and this month), the timesheet, the recent work, and the evaluation scores.
2. A person SHALL edit the skills, review the memory, and change the model. Each change is audited.
3. MEMORY notes SHALL say who wrote them; a teammate's own note may be edited by the teammate only through a proposal (R4).

## R3. Hire

1. THE hire flow SHALL have five steps: role template, name and face, model and skills, owner and budget, and evaluation and activation.
2. A teammate SHALL be evaluated on a set of briefs with expected outputs (the skill's evaluation) before it is activated. A failing evaluation keeps it in evaluation.
3. The owner SHALL be a person. A teammate SHALL NOT be activated without an owner and a budget.

## R4. Improvement proposals

1. A TEAMMATE SHALL propose a change to its own skills or memory. A proposal SHALL show the before and after, the reason, and the evidence from graded runs (for example "7 of the last 40 PRs were sent back for contract mismatches; replaying them with this step caught all 7").
2. ONLY THE OWNER SHALL approve or reject a proposal. An approved change is applied and audited; a rejected change is kept in history.
3. A teammate SHALL NOT apply its own proposal (D10 and K03-6).

## R5. Evaluation and graded runs

1. EACH evaluation SHALL score correctness, convention-following, test quality and cost per task, from graded runs (the scores shown on the profile).
2. A graded run SHALL be recorded with its inputs, its output, the grade and the cost, so the evidence in a proposal can be replayed.

## R6. Budget and models

1. EACH teammate SHALL have a daily budget and a monthly budget. A teammate at its daily budget SHALL stop taking tasks until the next day.
2. THE model SHALL be one of Haiku, Sonnet or Opus, with an escalation rule (for example "escalates to Opus for migrations").

## R7. Data

1. Teammate records SHALL live in `teams/teammates/` (config, skills, memory, board, logs, schedules), as they do today. The seed creates the empty folders and the Skill Library's standard skills, with no teammates.
