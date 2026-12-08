---
type: Design
title: 'KombuisCo K10 — Build Studio, the line and the sandboxes: design'
description: How tasks, runs, Sandbox Runners and pull requests fit together, and where the build gate and the merge rule are enforced.
tags: [kombuisco, specs, kombuisco-10-build-studio]
---

# KombuisCo K10 — Build Studio, the line and the sandboxes: design

> **Status: spec written 2026-12-05.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Flow of one task

```mermaid
flowchart LR
  T[Task on the line] -->|handed to coding teammate| R[Run file]
  R --> SB[Sandbox Runner]
  SB -->|diff and test results| R
  R --> CR[Code review teammate]
  CR -->|sent back| R
  R -->|passes self-review| PR[Pull request with evidence]
  PR --> SEC[Security review K12]
  SEC --> P[Person merges]
  P --> BG[Build package gate]
```

The run file (K02) holds every station's result. Each station's cost is written on the run as it happens (Platform's ledger, existing).

## Sandbox Runner

- One micro-VM per run, provided by `nooblyjs-accl-infrastructure`, created when the run starts and removed when it ends, so nothing persists between runs.
- Network: none by default. A run asks for egress to named hosts; the policy grants or refuses and the decision is in the audit log.
- Secrets are injected at the moment a tool call needs them (K03) and never written to the workspace.
- The workspace is a git worktree of the repository; the diff is the only thing that leaves the sandbox.

## The merge rule

A pull request has a `merge` action only for a person (K05 R5). The API refuses a merge request from a teammate, and a
PR with an open Critical security finding has its build gate blocked, so the merge would also be refused by the gate.

## Evidence pack

The evidence pack is computed from the run file, the test report and the security record. It is not written by the teammate that
produced the code.
