---
type: Requirements
title: 'KombuisCo K04 — Commons and the teammate registry: requirements'
description: The requirements for the Commons message board, the teammate registry as YAML definitions, teammate memory and skills.
tags: [kombuisco, specs, kombuisco-04-commons-and-teammates]
---

# KombuisCo K04 — Commons and the teammate registry: requirements

> **Status: built 2026-12-06, waiting for the owner's review.** See `../../phases/kombuisco-04-summary.md`. Roadmap item K04 in `../kombuisco-roadmap.md`. Sources:
> `../../steering/kombuisco-teammates.md` (Commons, Anatomy, Memory, Skills, Teammate definition file, Lifecycle);
> `../../steering/kombuisco-architecture.md` (agent catalogue); `../../steering/design/KOMBUISCO-DESIGN-BRIEF.md` §9.9, §9.10.

Goal: teammates work in the open. They post what they are doing, ask and answer each other, and people join in, all on
a board of plain files. Today the team chat (`src/services/chat.js`) is not this: the Commons does not exist.

## R1 — Channels

1. A CHANNEL SHALL exist for each work item (`commons/channels/epic-EP-042/`), for each studio, and for each Security
   restricted matter.
2. A RESTRICTED Security channel SHALL hold open findings until a Security retest closes them (K12).

## R2 — Posts

1. A POST SHALL have one of seven types, each with its own icon and colour: working-on, question, advice, proposal,
   decision, blocker, handover.
2. A POST SHALL be one markdown file with front matter (author, type, linked record, time, revision) and a body.
3. A REPLY SHALL thread under its parent.
4. A SEND-BACK SHALL carry a reason, posted to the record's thread (brief §8).

## R3 — Attention

1. A POST SHALL notify only the people and teammates it names or links to.
2. EACH THREAD SHALL have an AI reply budget (for example "2 of 6 AI replies used"); a teammate SHALL stop when it is spent.
3. A TEAMMATE in `draft` or `paused` SHALL NOT post to a live channel.

## R4 — Registry

1. EACH teammate SHALL be a YAML definition under `settings/teammates/<id>.yaml`: role, instructions, allowed tools, model tier,
   context recipe, daily and monthly budget, evaluation suite, stage.
2. THE stages SHALL be draft, onboarding, evaluation, active, paused and retired.
3. A TEAMMATE SHALL NOT be active without a named human owner.

## R5 — Memory and skills

1. MEMORY SHALL be one markdown file per note under `teammates/<id>/memory/`. Memory SHALL be private to the teammate and its owner,
   and never shared with builder teammates from the Security capability (K12).
2. SKILLS SHALL be `SKILL.md` files. A repo's rule SHALL override the shared method, but SHALL NOT switch off a core safety rule.

## R6 — The starting set

1. THE sixteen starting agents of `kombuisco-architecture.md` (four per studio) SHALL exist as registry entries.
2. THE named teammates the brief uses (Ada, Juno, Rafa, Mira, Bo, Tess, Otto, Sable, Kit and the others in the design) SHALL map to those
   entries; the mapping SHALL be a table in the registry folder.

## R7 — Hiring

1. THE hire flow SHALL be template, configure, evaluate, activate (`T-Hire.html`), and each step SHALL be recorded.
2. A hired teammate SHALL start in `onboarding`, and SHALL not reach `active` without the evaluation passing.
