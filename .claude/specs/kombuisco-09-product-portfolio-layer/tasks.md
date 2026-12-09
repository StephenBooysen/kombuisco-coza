---
type: Task List
title: 'Kombuis K09: Product Studio, the portfolio layer: tasks'
description: The task list and test script for K09, the strategy, themes, value streams, portfolios, products register and portfolio epics.
tags: [kombuisco, specs, kombuisco-09-product-portfolio-layer]
---

# Kombuis K09: Product Studio, the portfolio layer: tasks

> **Status: built 2026-12-09, waiting for the owner's review** (`../../phases/kombuisco-09-summary.md`). `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [x] 1. Record types and folders in the store; seed creates empty index files. _Design: Record types; R9.2_
- [x] 2. Product record and register: API, per-gate approvers (at least one person per gate), spend caps, default model. _R5.1 to R5.3_
- [x] 3. Product move and retire (30-day restore; records read-only on retire). _R5.4_
- [x] 4. Strategy: vision, positioning and target market on the product; goals with key-result meters; initiatives rolling up from epics. _R1.1 to R1.4_
- [x] 5. Strategic themes: measures, horizon, status, portfolios that support them; retired themes not assignable. _R2_
- [x] 6. Value streams: steps with products, flow time and throughput; move unlinks products. _R3_
- [x] 7. Portfolios: owner, budget, products, value streams, themes; the portfolio page. _R4_
- [x] 8. Portfolio epics: hypothesis template, outcomes, MVP, size, WSJF. _R6.1, R6.2_
- [x] 9. Go/no-go decisions on the two gated moves, decided by the named approvers (K05). _R6.3_
- [x] 10. WIP limit on Implementing per portfolio, refused with the reason. _R6.4_
- [x] 11. Teammates draft product epics, one per product, only once an epic is Implementing. _R6.5_
- [x] 12. Epic create wizard, four steps, into the Funnel. _R7_
- [x] 13. Screens: Strategy, Portfolios, Portfolio epics (funnel board), Products, Product edit, Strategic themes, Value streams, Epic create. Built on K08 layouts; no hardcoded content. _R5 to R7, R9_
- [~] 14. Root `npm test` green; stop for the owner's review. (2026-12-09: the host suite passes but for three tests that fail at HEAD too, unrelated to K09; the Product app's tests pass; the whole `test:apps` run and the e2e specs are still to run.)

**Test script.** Create a portfolio with two value streams and a theme; add a product with a gate approver for each gate; create a portfolio epic, move it through Reviewing and Analysing, decide the go/no-go, move it to Ready; a second Implementing epic beyond the WIP limit is refused; a teammate drafts one product epic per product only after Implementing.
