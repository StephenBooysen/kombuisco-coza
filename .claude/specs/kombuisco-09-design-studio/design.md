---
type: Design
title: 'KombuisCo K09 — Design Studio: design'
description: How the design work item, its records, the ADR block and the design package gate fit on the store and the approval rules.
tags: [kombuisco, specs, kombuisco-09-design-studio]
---

# KombuisCo K09 — Design Studio: design

> **Status: spec written 2026-12-05.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Records

```text
products/picking/designs/DW-042/
  design.md                 # overview, intake checklist, links to the product package
  business-requirements.md
  solution.md               # options, chosen option, C4 references
  system-design.md
  contracts/picking-api.openapi.yaml
  contracts/picking-events.asyncapi.yaml
  adr/ADR-020-slotting-cache.md
  nfr.md
```

Each file has front matter with its id, status, revision and links to the product package (`PP-042`) and to the epic.

## Gate block

```mermaid
flowchart TD
  A[Design package DP-042] --> B{All linked ADRs accepted?}
  B -- no --> X[Approve disabled: Can't approve until ADR-020 is accepted]
  B -- yes --> C{Must-pass checks pass?}
  C -- no --> Y[Approve disabled with the failing check]
  C -- yes --> Z[Named approver can approve]
```

The block is computed by the API from the linked records, so it cannot be bypassed by a client.

## Threat model hand-off

Design sends a request to Security (K12) with the design files. Security returns its own threat model as a separate record. A gap
between the two is a finding in the Security channel (K04), not an edit to the design.

## Contracts

OpenAPI and AsyncAPI are validated with a schema check on save. A contract that changes an endpoint in use is flagged to Build as
a handover note in the Commons.
