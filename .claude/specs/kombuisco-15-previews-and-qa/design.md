---
type: Design
title: 'KombuisCo K15 — Live previews and agent-driven app QA: design'
description: How a preview is created and linked from the build gate, and how the QA agent runs against it within scope and budget.
tags: [kombuisco, specs, kombuisco-15-previews-and-qa]
---

# KombuisCo K15 — Live previews and agent-driven app QA: design

> **Status: spec written 2026-12-05.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Flow

```mermaid
flowchart LR
  PR[Pull request] --> ENV[Preview environment from Infrastructure]
  ENV --> URL[Preview link]
  URL --> QA[QA agent: steps from acceptance criteria]
  QA -->|fail| CT[Coding teammate repair K14]
  QA -->|results| EV[Evidence on the PR]
  URL --> BG[Build gate shows link]
  EV --> BG
  PR -->|merged or closed| DEST[Environment destroyed]
```

## Scope and budget

The QA agent's browser runs in an attack-free test sandbox (K10) whose egress is the preview host listed in the scope file (K12).
Its run has a step limit, a time limit and a cost limit written on the run; it stops when any is spent and says which.

## Steps

A QA step is generated from an acceptance criterion and kept as a record (`qa/steps.md` on the PR). A person can edit a step; the
edit is versioned by the revision like any record.
