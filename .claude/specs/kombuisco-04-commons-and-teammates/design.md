---
type: Design
title: 'KombuisCo K04 — Commons and the teammate registry: design'
description: How the Commons channels, posts and attention rules are stored as files, and how teammates are defined and remembered.
tags: [kombuisco, specs, kombuisco-04-commons-and-teammates]
---

# KombuisCo K04 — Commons and the teammate registry: design

> **Status: built 2026-12-06, waiting for the owner's review.** Decisions made while building are in the phase summary. Requirements in `requirements.md`; tasks in `tasks.md`.

## Storage

```text
commons/channels/
  epic-EP-042/
    2026-12-05-0931-working-on-ada.md
    2026-12-05-1002-question-bo.md
  security-restricted/
    SF-014-open.md
settings/teammates/
  ada.yaml
teammates/ada/memory/
  2026-12-04-picking-lanes.md
```

A post is a file, so it is searchable by the index (K02) and visible in Git-free backups.

## Posting path

```mermaid
flowchart LR
  T[Teammate run] -->|checks stage and budget| G[Attention rules]
  G -->|allowed| P[Write post file]
  P --> E[Event log]
  P --> N[Notify named people and teammates]
  H[Person reply] --> P
```

The teammate's post goes through `checkAgentWork()` (Platform, existing) as every agent action does, and the write goes
through the store library (K02), which bumps the revision and appends the event.

## Teammate definition

```yaml
id: ada
name: Ada
job_title: Product writer
studio: product
stage: active            # draft | onboarding | evaluation | active | paused | retired
owner: priya.naidoo      # a named person; required for active
model: { default: sonnet, escalate_to: opus }
budget: { daily: 8, monthly: 160 }
tools: [read-records, draft-section, post-commons]
context_recipe: [product-package, epic, approved-ideas]
evaluation: evals/product-writer.yaml
skills: [acceptance-criteria, rice-scoring]
```

A teammate never holds a role that approves or merges (K03).

## Mapping of the starting agents

The sixteen catalogue roles in `kombuisco-architecture.md` are the registry's templates. The named teammates in the brief are
instances of them (for example Ada as Product Writer). A table in `settings/teammates/README.md` keeps that mapping.
