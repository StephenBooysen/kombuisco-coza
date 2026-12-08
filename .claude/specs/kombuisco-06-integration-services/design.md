---
type: Design
title: 'KombuisCo K06 — Git sync for code: design'
description: How the git service works through the folder, the links file, the queue and the Bitbucket write gate.
tags: [kombuisco, specs, kombuisco-06-integration-services]
---

# KombuisCo K06 — Git sync for code: design

> **Status: spec rewritten 2026-12-05 (D5).** Requirements in `requirements.md`; tasks in `tasks.md`.

## Shape

The factory writes every record to the local folder (K02). Only code changes leave the folder, and only through one git service.
The core never calls Bitbucket, and the service works only through the folder and the repository.

```mermaid
flowchart LR
  CORE[Factory core] -->|writes records and code| F[(Local factory folder)]
  F --> GS[git service]
  GS -->|commit and push branch| BB[Bitbucket]
  BB -->|pull request state| GS
  GS -->|pushed state| F
  GS -.->|offline| Q[Queue]
```

## Links

`integrations/git/links.md` maps a factory record to its branch and commit:

```text
EP-042 -> branch factory/EP-042-wave-picking, last pushed commit 3f9c2a1
```

## Queue

A change made while the service is down has no pushed commit yet, so it is found on the next run by comparing the folder's
revision with the last one pushed. Each push is recorded, so nothing goes out twice.

## Writes

Every outbound call to Bitbucket goes through the existing write gate (`src/services/devtools/writes.js`): nothing is sent unless
`DEVTOOLS_WRITES=true`, an Owner has switched Bitbucket to Send, and a write token is set. Tests never write.
