---
type: Design
title: 'Kombuis K11: Design Studio: design'
description: The record types and folders under design/, the contract diff, the ADR register and how the design gate reads its checks from the records.
tags: [kombuisco, specs, kombuisco-11-design-studio]
---

# Kombuis K11: Design Studio: design

> **Status: spec written 2026-12-08, not started.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Record types and folders (under `design/`)

| Record | Folder | Notes |
| --- | --- | --- |
| Design work item | `work-items/<id>.md` | `from` (product package id), `intake` (checklist), `questions`, `owner`, `approvers` |
| Business rule | `requirements/rules/<id>.md` | `rule`, `priority`, `stories` |
| Glossary term | `requirements/glossary.md` | term and meaning |
| Process | `requirements/process/<id>.bpmn` and `.md` | the diagram and its notes |
| arc42 section | `architecture/<n>-<name>.md` | sections 1 to 12 |
| C4 model | `architecture/c4.dsl` | Structurizr text, rendered in the screen |
| Component design | `systems/<system>/components/<id>.md` | `system`, `responsibilities` |
| Data model | `systems/<system>/data-model.md` | fields and types |
| Runtime view | `systems/<system>/runtime/<id>.md` | the call sequence |
| Contract | `contracts/<system>/<kind>/` | OpenAPI (`openapi.yaml`) or AsyncAPI, with `versions/` for the diff |
| ADR | `adr/<id>.md` | MADR fields and `status`, `supersedes` |
| Quality scenario | `quality/<id>.md` | `attribute`, `scenario`, `measure`, `verified_by` |
| Threat | `threats/<id>.md` | STRIDE category, `mitigation` (task id) |

## Contract diff

The diff compares the contract with its previous version in `versions/`. Each change is classified as added, changed, removed, or breaking (a removal or a required field added). A breaking change adds a gate check that every consumer has acknowledged. Consumers come from the contract's `consumers` list, maintained from the integrations (K06) and the teams' repositories.

## Gate checks

The design gate reads the records; it does not hold its own copy. Its checks are:

| Check | Reads |
| --- | --- |
| ADRs accepted | `adr/*.md` where `status` is Proposed for a required decision |
| Contracts acknowledged | `contracts/*` consumers |
| Threat mitigations | `threats/*` where `mitigation` is empty |
| Traceability | `work-items/<id>.md` `from` is an approved product package |
| Quality verification | `quality/*` where `verified_by` is empty |
| Reviewer findings | the Architecture Reviewer's findings records |

## Verification

- Unit tests for the diff classification (added, changed, removed, breaking).
- Gate tests: a proposed ADR blocks; an unacknowledged breaking change blocks; a threat with no mitigation blocks; the blocked reason names the check.
- The static sample-name scan (K08) covers the screens.
