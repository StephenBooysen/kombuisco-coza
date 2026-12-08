---
type: Design
title: 'Kombuis K16: Teammates and the improvement loop: design'
description: The teammate lifecycle, the evaluation runs, the improvement proposal record and the diff and evidence shown to the owner.
tags: [kombuisco, specs, kombuisco-16-teammates-and-improvement]
---

# Kombuis K16: Teammates and the improvement loop: design

> **Status: spec written 2026-12-08, not started.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Lifecycle

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> onboarding: owner, budget, model set
  onboarding --> evaluation: skills loaded
  evaluation --> active: evaluation passes
  evaluation --> evaluation: evaluation fails (kept)
  active --> paused: owner pauses
  paused --> active: owner resumes
  active --> retired
  paused --> retired
```

## Records (under `teams/teammates/`)

| Record | Folder | Notes |
| --- | --- | --- |
| Teammate | `teammates/<id>/config.md` | `name`, `job`, `studio`, `model`, `escalates_to`, `owner`, `budget_day`, `budget_month`, `stage` |
| Skill | `skills/<id>.md` | the skill text and its evaluation briefs |
| Memory note | `teammates/<id>/memory/<id>.md` | `scope` (personal, team), `author` |
| Graded run | `teammates/<id>/graded-runs/<id>.md` | `inputs`, `output`, `grades`, `cost` |
| Improvement proposal | `teammates/<id>/proposals/<id>.md` | `target` (skill or memory id), `before`, `after`, `reason`, `evidence` (graded-run ids), `status`, `decided_by` |

## Improvement proposal

A proposal is written by the teammate from its graded runs. The screen shows the diff of `before` and `after` (inline or side by side), the evidence as a small table of the runs it cites, and the before and after scores. The owner approves or rejects. Approval writes the new skill text through the store library and records the decision; the teammate has no write access to its own skill file (D10, K03-6).

## Evaluation

An evaluation runs the skill's briefs, each with expected outputs, through graded runs. A brief is scored automatically; the score and the cost are recorded. The activation step reads the latest evaluation: a pass sets the stage to active.

## Budget

The factory's clock resets the daily budget at midnight in the factory's timezone. A teammate at its daily cap is refused new tasks, with the reason, until the reset.

## Verification

- A proposal cannot be applied by the teammate that wrote it (the write is refused).
- Evaluation: a failing set keeps the teammate in evaluation; a passing set activates it.
- Budget: a teammate at its daily cap is refused a task; the reset with the dev clock lets it take one.
