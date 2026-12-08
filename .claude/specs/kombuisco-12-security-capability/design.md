---
type: Design
title: 'KombuisCo K12 — Security capability: design'
description: How the scope file, the three testing modes, the sandboxes, the findings lifecycle and the gates are built on the existing Security app.
tags: [kombuisco, specs, kombuisco-12-security-capability]
---

# KombuisCo K12 — Security capability: design

> **Status: spec written 2026-12-05.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Parts

```mermaid
flowchart TD
  TM[Threat model from code and running system] --> SC[Scope file per product]
  SC --> CA[Code auditing: every change and scheduled full audit]
  SC --> EH[Ethical hacking]
  EH --> WB[White box]
  EH --> GB[Gray box]
  EH --> BB[Black box]
  CA --> F[Findings]
  WB --> F
  GB --> F
  BB --> F
  F --> G{Severity gate}
  G -- Critical --> BLK[Blocks merge and go-live]
  G -- High --> AR[Approver accepts risk, permanent]
  G -- Medium or Low --> BK[Build backlog item]
  BLK --> FIX[Fix generated, rescanned, given to a person]
  FIX --> RT[Retest by Security]
  RT --> CL[Closed]
```

## Scope file

```yaml
# settings/security/scope/picking.yaml
product: picking
approved_by: [security-lead, priya.naidoo]
expires: 2027-03-31
hosts:
  preview: [preview-*.picking.example]     # ephemeral environments
  staging: [staging.picking.example]
accounts: [test-picker-01, test-admin-01]
production_window: { from: 2026-12-10T22:00Z, to: 2026-12-10T23:00Z, approved_by: priya.naidoo }
forbidden: [load, destructive]
```

Every test request carries the scope check. The check is done by the network policy of the attack sandbox as well, so a tester
that ignores it still cannot reach an out-of-scope host.

## Attack sandbox

A Sandbox Runner (K10) with egress allow-listed to the scope file's hosts only. It is created for one engagement and destroyed at its end.
The kill switch removes the egress rule and stops the micro-VM.

## Findings

A finding is a record under `security/findings/SF-014.md` with severity, state, reproduction, evidence (the sandbox log excerpt),
the owner (the item's approver) and, for High, the permanent accepted-risk record. Its thread is the restricted Commons channel.

## Independence in practice

- Security teammates are registered with a separate model route (`settings/models.yaml`); the registry rejects a builder model for
  a Security teammate where a second provider is configured.
- Security memory lives under its own teammate folder and the Commons rule for builder reads excludes it (K04 R5).
