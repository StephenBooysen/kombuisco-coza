---
type: Phase Summary
title: 'KombuisCo K04: Commons and the teammate registry, summary'
description: 'The summary of KombuisCo K04: the Commons attention rules (named-only notifications, the AI reply budget per thread, the stage check for posting, send-backs), the teammate registry with stages and the hire flow, memory as one note per file, SKILL.md skills with core safety rules, and the sixteen starting teammates with the named mapping. What is built, what is not, the decisions, and the tests.'
tags: [kombuisco, phases, kombuisco-04-commons-and-teammates]
---

# KombuisCo K04: Commons and the teammate registry, summary

> **Built 2026-12-06, waiting for the owner's review.** Spec: `.claude/specs/kombuisco-04-commons-and-teammates/`. Roadmap:
> `.claude/specs/kombuisco-roadmap.md` K04. Owner decisions that K04 uses: D9 (the models come from the `nooblyjs-core` AI
> service, selected in the AI teams settings) and D11 (the Security Lead is Jeff).

## What was built

Most of the Commons and registry routes already existed from K02 (channels, posts, `/teammates` CRUD). K04 adds the rules
the spec asks for, the hire flow, memory, skills, and the starting set.

- **Attention rules** (`src/kombuisco/api/routes.js`, Commons posts):
  - A post notifies only the people it names (`mentions`) and the author of the post it replies to. The list is stored as
    `notify` on the post (R3.1). Nothing delivers the notification yet; see the gaps.
  - Every thread gets an AI reply budget, `ai_reply_budget`, six by default, set on its first post. A teammate's reply is
    counted against it; past the budget the reply is refused with `budget-spent` (403) and audited as
    `commons.budget_spent` (R3.2). People's replies never count.
  - A teammate in `draft`, `paused` or `retired` cannot post to a live channel. The refusal is audited as
    `access.refused` (R3.3). `mayPost` in `src/kombuisco/teammates/rules.js` holds the rule.
  - **Threads.** Every post carries `thread`, the id of its first post (R2.3).
  - **Send-backs.** A send-back is a `decision` post with `send_back: true` in a work item's channel, whose body is the
    reason. A send-back without a reason, or of another kind, is a 422 (R2.4). K05 will call this from the gate's
    send-back action.
- **Registry** (`src/kombuisco/teammates/rules.js`, `routes.js`):
  - Stages: draft, onboarding, evaluation, active, paused, retired (R4.2). `definitionProblems` checks each field and
    names it.
  - An owner must be a name that is not a teammate (R4.3). `active` needs the owner and a passed evaluation (R7.2).
  - `POST /teammates` with `template` hires from one of the sixteen starting templates. The teammate starts in
    `onboarding`, with the template step recorded.
  - `POST /teammates/{id}/hire-steps` records template, configure, evaluate and activate, in order, with who and when
    (R7.1). Evaluate can be repeated until it passes. Activate needs a passed evaluation.
- **Memory** (`routes.js`): one markdown note per file under `teammates/<id>/memory/`, with an id `MEM-n`. The teammate
  itself and its named owner may list, read and write it. Anyone else gets 404, so a builder teammate cannot see
  Security's memory (R5.1, test script 4).
- **Skills** (`src/kombuisco/teammates/skills.js`): `parseSkill` reads a `SKILL.md` (name, description, body). `effectiveRules`
  takes a repository's overrides over five core safety rules. It may add rules or replace the text of a non-core one.
  It refuses to switch off a core rule (R5.2).
- **The starting set** (`src/kombuisco/teammates/catalogue.js`, `src/kombuisco/seed.js`): the sixteen catalogue agents as templates
  (Product 5 with the UX Designer, Design 3, Build 4, Ops 4). Nine named teammates fill nine of them. The seed writes all
  sixteen. The nine named ones are active, with their hire steps recorded and their evaluation passed. The seven others
  are drafts. `settings/teammates/README.md` holds the mapping table (R6).

## Mapping of the named teammates

| Named | Template | Mapping |
| --- | --- | --- |
| Ada | Product Writer | confirmed by the design (Ada drafts the PRD sections) |
| Juno | UX Designer | confirmed by the design (UX Lead) |
| Rafa | Solution Architect | **to confirm**: the design gives Opus and an architecture role; not stated |
| Mira | Backlog Planner | **to confirm**: the design gives a business analyst, which is nearest to this template |
| Bo | Coder | confirmed by the design (coding teammate) |
| Tess | Test Engineer | confirmed by the design (Test Lead) |
| Otto | Release Manager | confirmed by the design (release engineer) |
| Sable | Security Reviewer | confirmed by the design (security tester) |
| Kit | Code Reviewer | **to confirm**: named in the sample data only; no role given |

## Decisions made while building

- **K04-1 Hire starts in onboarding.** A teammate hired from a template starts in `onboarding`, as R7.2 says. A teammate
  created without a template still starts in `draft`, as before.
- **K04-2 Notifications are named, not broadcast.** `notify` lists the mentioned names and the parent's author. Delivery
  is left to K05 and K07.
- **K04-3 Budget counts replies only.** A teammate's root post costs nothing; its replies count against the thread's
  budget. Six is the default, from the steering document.
- **K04-4 Memory is private to the teammate and its owner.** Admin does not read it. Only the owner and the teammate
  see the notes, as R5.1 says.
- **K04-5 Evaluate can repeat.** A failed evaluation is retried after configure, until it passes.
- **K04-6 Who may post.** Onboarding and evaluation may post; only draft, paused and
  retired may not. R3.3 names draft and paused, and retired is never live.
- **K04-7 The security channel keeps its K02 path,** `commons/channels/security/`, not the `security-restricted/` folder
  in the design. Both are restricted; the path is the only difference.

## Tests

`test/kombuisco/teammates.test.js` (12 tests): the four test script steps (1 notify and thread; 2 draft refused and audited,
and paused refused; 3 the budget runs out and is audited; 4 memory private to Security's teammate), send-backs, the hire
flow with its order and its refusals, the owner rule, the field checks, skills and the core rules, and the starting set.
The existing contract, index and API tests were updated for the new routes, the sixteen teammates and the nine active
ones. `test/kombuisco/helpers.js` can now sign in as a teammate (`x-test-person: teammate:<id>`).

`node --test --test-force-exit test/kombuisco/*.test.js`: 87 pass.

`npm run test:host`: 533 of 534 pass. The one failure is `test/strategy.test.js` step 3 (a budget by value stream). It
fails at HEAD as well, before K04.

## Not built yet, and what is open

1. **K04.9 screen.** The hire flow is an API. The Teammates screen `T-Hire.html` is not built.
2. **K04.2 icons and colours.** The seven post types are data. Their icons and colours belong to the screens.
3. **K04.5 fields.** `instructions` and the evaluation suite are accepted but not checked. The daily and monthly budgets
   are stored but not enforced; the Commons budget in tokens, from the steering document, is not built.
4. **K04.7 skills in use.** The parser and the core rules are tested. There is no skills folder, no route and no run that
   loads a skill.
5. **Notifications.** `notify` is stored. Nothing sends it to anyone yet.
6. **Reflections.** The steering document has a teammate write a reflection at the end of each assignment. No assignment
   runs yet, so nothing writes one.
7. **The owner's decisions.** Rafa, Mira and Kit's roles (table above). The security-channel path (K04-7). Whether an
   Admin may read a teammate's memory (K04-4). Jeff is the Security Lead (D11), but the seed has no person Jeff, so the
   access file must name them before the role means anything.
