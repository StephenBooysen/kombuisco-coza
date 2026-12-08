---
type: Design
title: 'Kombuis K09: Product Studio, the portfolio layer: design'
description: The record types, folders and API routes for strategy, themes, value streams, portfolios, the products register and portfolio epics with lean portfolio management.
tags: [kombuisco, specs, kombuisco-09-product-portfolio-layer]
---

# Kombuis K09: Product Studio, the portfolio layer: design

> **Status: spec written 2026-12-08, not started.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Record types and folders

| Record | Folder (under `product/`) | Front matter (main keys) |
| --- | --- | --- |
| Product | `products/<key>.md` (and `products.yaml` index) | `key`, `portfolio`, `stage`, `owner`, `budget_year`, `spend_cap_day`, `default_model`, `gates` (gate → approver ids), `integrations`, `environments` |
| Strategic theme | `themes/<id>.md` | `status`, `horizon`, `executive_owner`, `measures` (baseline, target, now), `supports` (portfolio ids) |
| Value stream | `value-streams/<id>.md` | `portfolio`, `serves`, `starts_when`, `ends_when`, `target_flow_h`, `steps` (name, products) |
| Portfolio | `portfolios/<id>.md` | `owner`, `budget_year`, `themes`, `products` |
| Goal | `goals/<id>.md` | `scope` (product or portfolio), `key_results`, `period` |
| Initiative | `initiatives/<id>.md` | `goal`, `owner`, `epics` |
| Portfolio epic | `portfolio-epics/<id>.md` | `stage` (funnel stages), `size`, `wsjf`, `hypothesis` (the six fields), `outcomes`, `mvp`, `portfolio`, `themes`, `value_streams`, `products`, `gonogo` (decisions) |

The record types are part of the store (K02). The seed creates the empty folders and index files only.

## API

- `GET/POST /v1/products`, `PATCH /v1/products/{id}` (with `If-Match`).
- `GET/POST /v1/themes`, `GET/POST /v1/value-streams`, `GET/POST /v1/portfolios`.
- `GET/POST /v1/portfolio-epics`, `POST /v1/portfolio-epics/{id}/move` (refuses a move that breaks the WIP limit, and opens a go/no-go decision for the two gated moves).
- `POST /v1/decisions/{id}/decide` is shared with K05's approvals; a go/no-go is an approval with the decision kind `go-no-go`.

## Lean portfolio management

```mermaid
flowchart LR
  C[Captured] --> R[Reviewing] --> A[Analysing] -->|go/no-go| Y[Ready] -->|go/no-go + WIP check| I[Implementing] --> D[Done]
```

The WIP limit is a count of portfolio epics in Implementing for the portfolio. The check runs in the move endpoint. WSJF is `(business value + time criticality + risk reduction) / job size`, recomputed when an input changes; the inputs are fields on the epic.

## Strategy and vision

A product's vision and positioning are fields on the product record. The Strategy screen shows them with goals and initiatives. The portfolio's Strategy view is a roll-up, not a second copy.

## Verification

- A unit test for the WSJF calculation and for the WIP refusal.
- A test that a Ready to Implementing move without a go decision is refused.
- The static sample-name scan (K08) covers the screens.
