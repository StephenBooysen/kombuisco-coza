---
type: Design
title: 'Kombuis K09: Product Studio, the portfolio layer: design'
description: The record types, folders and API routes for strategy, themes, value streams, portfolios, the products register and portfolio epics with lean portfolio management.
tags: [kombuisco, specs, kombuisco-09-product-portfolio-layer]
---

# Kombuis K09: Product Studio, the portfolio layer: design

> **Status: built 2026-12-09, waiting for the owner's review.** Requirements in `requirements.md`; tasks in `tasks.md`; what was built in `../../phases/kombuisco-09-summary.md`. Where the build differs from this design, "As built" at the end says so.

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
- As built: `test/kombuisco/portfolio.test.js` (the rules; the test script end to end; retire and restore; themes; moving a value stream; the Product folder; moving K02 products; the import) and the contract test's plan for every new operation.

## As built (2026-12-09)

Owner decisions of 2026-12-09 (roadmap CHG-033), and the choices the build made:

- **Where the records live.** In the Product folder, `DATA_DIR/product/`, as R9.1 says, through the factory core: the core's store has an *area* for the Product folder (`src/kombuisco/store/layout.js`) holding only the parts in the table above, with the one index, event log and watcher. A file in those folders without `type` is the Product app's own (its portfolio and value-stream documents) and is never indexed or changed. The Product app's first start ignores the core's parts, so it still writes its defaults.
- **A product is `products/<id>.md`**, not `<key>.md`: the id is the stable name other records link to (work items name `product: delivery`); the key (`DLV`) is a field that is fixed once made. `products.yaml`, `themes.yaml` and the added `portfolios.yaml` are the folder's settings (defaults, restore days, horizons, the default WIP limit, the scorecard, the decision target), written by the Product app's seed with no records (R9.2). Empty folders are made when their first record is written.
- **Ids.** Portfolios `PF-NNN`, themes `TH-NNN`, value streams `VS-NNN`, goals `GOAL-NNN`, initiatives `INIT-NNN`, portfolio epics `PEPIC-NNN`; a record's file is `<ID>-<slug>.md`. Links are kept once: a product names its portfolio, a value stream its portfolio and each step's products, a theme the portfolios that support it (`supports`); a portfolio's products, value streams and themes are worked out when it is read.
- **A goal** names its product or its portfolio (`product:` or `portfolio:`), not a `scope` field.
- **Go/no-go.** A K05 gate of kind `go-no-go` in `approvals/go-no-go/GNG-NNN.md`, voted by the portfolio's `approvers` (lean portfolio management, each holding the Approver role). `POST /v1/decisions/{id}/decide` is that vote (go approves; no-go sends back with its reason); `POST /v1/approvals/{id}/votes` works on it too. A go moves the epic at once if it still can; a go held back by the WIP limit is used by the next move.
- **Drafting** is a run of kind `draft-product-epics` (`src/kombuisco/portfolio/drafting.js`), started by the move into Implementing: one step a product, by an active teammate assigned to it (Product Studio's first), as a teammate task through the host's teammates service. The draft is an epic work item, status draft, with `portfolio_epic` and the product's product-package approvers. A product with no teammate, or sunset or retired, is skipped with the reason on the run.
- **Retire.** `POST /v1/products/{id}/retire` needs the product's name in `confirm`; its records become read-only (writes refused with `product-retired`) and its teammates unassigned, and `POST …/restore` within the restore days puts both back.
- **The catalogue** (`product/catalogue.yaml`) and the objectives (CHG-018) are imported once at the first start after K09 (`src/kombuisco/portfolio/import-catalogue.js`, marker `.kombuisco/imports/catalogue`). An imported portfolio or value stream keeps its old id in `legacy_id`, and the old addresses (`/product/portfolios/pfl_digital`) open the record it became. The old Portfolios page and its objectives panel are removed; the board, ideas and specs keep the catalogue's labels until K10.
- **Screens** are in the Product app, `public/js/pages/portfolio-layer/`, on the K08 list layout and the `kr-` elements, their words in `system/config/copy.yaml` under `portfolio`. The sidebar has Portfolios (with the tabs Portfolios, Strategic themes, Value streams, Epics, Products) and Strategy, as the design's Product Studio shows. People are typed as ids (the server checks each is a person with the Approver role where it must be): no list of people is open to every role yet.
- **Flow measures** of a value stream (actual flow time, throughput) are returned as not measured until the factory reads them from delivery (K13 metrics).
