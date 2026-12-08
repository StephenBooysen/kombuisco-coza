---
type: Design
title: 'Kombuis K10: Product Studio, discovery and delivery: design'
description: The record types, the public portal route and its isolation, the scorecard engine and the screens built on the K08 layouts.
tags: [kombuisco, specs, kombuisco-10-product-discovery-and-delivery]
---

# Kombuis K10: Product Studio, discovery and delivery: design

> **Status: spec written 2026-12-08, not started.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Record types

| Record | Folder (under `product/`) | Notes |
| --- | --- | --- |
| Feedback | `signals/feedback/<id>.md` | `source`, `customer`, `importance`, `status`, `highlights` (text range, linked record) |
| Idea | `ideas/<id>.md` | `votes`, `scorecard` (driver values and the computed score), `status`, `merged_into`, `promoted_to` |
| Release | `releases/<id>.md` | `dates`, `capacity_points`, `status`, `contents` (epic ids with points) |
| Epic | `specs/<id>/` (PRD, stories, flows, prototypes) | `goal`, `initiative`, `release`, `score`, `readiness` (the six checks) |
| UX flow | `ux/flows/<id>.md` | `epic`, `diagram` (source), `comments` |
| Prototype | `ux/prototypes/<id>/` | `epic`, `screens`, `comments` (with pin positions) |
| Design-system proposal | `ux/design-system/proposals/<id>.md` | `status`, `change` |
| Accessibility finding | `ux/accessibility/<id>.md` | `criterion`, `result`, `severity`, `record_fix` |

## Public portal

The portal is a separate server route, `/ideas`, served by the factory core's public router. It has its own process boundary: it reads only public records (ideas and their public status), accepts votes and comments through rate-limited endpoints, and writes to the feedback inbox. It holds no session. Its branding is read from the product's settings (`product/products.yaml`). It is reachable through a separate listener in production, so the internal workspace is not exposed (PM-NFR-01).

## Scorecard engine

The engine is a small function over the driver fields: RICE is reach × impact × confidence ÷ effort; the formula is stored with the score, so "Why first" shows it. Changing a driver recomputes the score and records the change in the event log.

## Roadmap and releases

The roadmap is a view over epics and ideas, grouped by Now, Next and Later (a field on the epic) and by initiative swimlanes. Releases compute capacity as the sum of the points of their epics; the meter reads that sum.

## Gate

The product package gate is K05's approval gate with the readiness checks from R7.2. The evidence pack is built from the PRD revision, the stories, the flows and prototype links, the accessibility findings and the feedback highlights.

## Verification

- Unit tests for the RICE calculation, the duplicate merge (both vote sets kept), and the six readiness checks.
- Portal tests: no session cookie is set; a vote from the same client twice in a window is refused; only public fields are returned.
- The static sample-name scan (K08) covers the portal pages.
