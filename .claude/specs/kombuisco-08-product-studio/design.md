---
type: Design
title: 'KombuisCo K08 — Product Studio: design'
description: How the product records, the product package and its gate, and the UX artifacts are built on the KombuisCo store and components.
tags: [kombuisco, specs, kombuisco-08-product-studio]
---

# KombuisCo K08 — Product Studio: design

> **Status: spec written 2026-12-05.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Records

| Record | File | Notes |
| --- | --- | --- |
| Strategy | `products/<p>/strategy.md` | Vision, goals, initiatives |
| Feedback | `products/<p>/feedback/FB-1180.md` | Source, importance, links |
| Idea | `products/<p>/ideas/ID-090.md` | Votes, RICE, duplicate flag |
| Epic | `products/<p>/epics/EP-042-wave-picking/epic.md` | PRD sections in the body |
| Story | `products/<p>/epics/EP-042-wave-picking/stories/ST-…md` | Acceptance criteria |
| UX artifact | `products/<p>/epics/EP-042-wave-picking/ux/…` | Flows, prototypes, tokens |
| Product package | `gates/PP-042.md` (K05) | Contents list and checks |

The folder layout follows `kombuisco-application-architecture.md` ("Folder layout"). Each record carries the revision (K02).

## Product package

```mermaid
flowchart LR
  I[Idea promoted] --> E[Epic drafted by teammates]
  E --> S[Stories and acceptance criteria]
  E --> U[UX flows and prototypes]
  S --> R{Readiness checks pass?}
  U --> R
  R -- yes --> G[Product package gate PP-042]
  G -- approved by named approver --> D[Handed to Design]
  G -- sent back with reason --> E
```

The package is a gate record whose `contents` list points at the records above. Its checks come from the definition of ready.

## Public portal

The portal is the only route without sign-in. It serves a fixed page per product from a token (`/product/f/<token>`, Phase 25a),
renders only fields marked public in the front matter, and rejects any request that asks for an internal record.

## Notifications for shipped work

When a release record links feedback items, the notification service (`src/services/notify.js`) tells the people who gave
the feedback, once each, through the channel they used.
