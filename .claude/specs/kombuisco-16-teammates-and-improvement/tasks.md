---
type: Task List
title: 'Kombuis K16: Teammates and the improvement loop: tasks'
description: The task list and test script for K16, the roster and lifecycle, the profile, the hire flow with evaluation, and improvement proposals approved by the owner.
tags: [kombuisco, specs, kombuisco-16-teammates-and-improvement]
---

# Kombuis K16: Teammates and the improvement loop: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Lifecycle stages (draft, onboarding, evaluation, active, paused, retired) on the teammate record; only active teammates take work. _R1.2_
- [ ] 2. Roster: cards and rows with state, budget today, owner, stage; filters; Hire and proposals links. _R1.1, R1.3_
- [ ] 3. Profile: role, skills, knowledge packs, memory (personal and team), model and escalation, budgets, timesheet, recent work, scores. _R2.1_
- [ ] 4. Edits to skills, memory and model, each audited; memory notes show their author. _R2.2, R2.3_
- [ ] 5. Hire flow: five steps; owner and budget required; activation only after a passing evaluation. _R3_
- [ ] 6. Graded runs recorded with inputs, output, grades and cost. _R5.2_
- [ ] 7. Evaluation: briefs with expected outputs; the four scores; a failing set keeps the stage at evaluation. _R5.1, R3.2_
- [ ] 8. Improvement proposals written from graded runs, with before and after, reason and cited evidence. _R4.1_
- [ ] 9. Owner approves or rejects; approval writes the skill through the store and is audited; the teammate cannot apply its own proposal. _R4.2, R4.3_
- [ ] 10. Daily and monthly budgets; a teammate at its daily cap is refused with the reason; reset on the factory clock. _R6.1_
- [ ] 11. Model escalation rule shown and applied (for example to Opus for migrations). _R6.2_
- [ ] 12. Screens: roster, profile, hire, improvement proposals. Built on K08 layouts; no hardcoded teammates. _R1 to R4_
- [ ] 13. Root `npm test` green; stop for the owner's review.

**Test script.** Hire a teammate: it stays in evaluation until its briefs pass, then becomes active. A teammate writes an improvement proposal citing five graded runs; the owner sees the before and after and the evidence, and approves; the skill file changes, and the teammate's attempt to write it directly is refused.
