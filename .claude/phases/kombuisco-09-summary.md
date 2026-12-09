---
type: Phase Summary
title: 'Kombuis K09: Product Studio, the portfolio layer: summary'
description: What K09 built (strategy, strategic themes, value streams, portfolios, the products register, portfolio epics with lean portfolio management, and their screens), how to check it, and what is still open.
tags: [kombuisco, phases, kombuisco-09-product-portfolio-layer]
---

# Kombuis K09: Product Studio, the portfolio layer: summary

> **Status: built 2026-12-09, waiting for the owner's review.** Spec: `.claude/specs/kombuisco-09-product-portfolio-layer/`
> (the design's "As built" section has the details). Only the owner marks it verified.

## What a person sees

- **Product Studio's sidebar** has Portfolios and Strategy under Strategy (`system/config/shell.yaml`).
- **The Portfolios page** has five tabs: Portfolios (a card each, with owner, budget, counts and epics in
  Implementing against the WIP limit), Strategic themes, Value streams, Epics and Products. Each is a list on the K08
  list layout, with filters, search and saved views; each record opens on its own page, where a person who may write
  changes it.
- **A portfolio's page**: owner, budget, WIP limit and lean portfolio management's approvers; the themes it supports;
  its value streams with their steps and products; a products × value streams matrix; its epics by stage.
- **A strategic theme**: what success looks like, horizon, executive owner, status, measures (baseline, target, now,
  with a meter), the portfolios that support it, and the portfolio epics working towards it. Retired, it is read-only
  and offered to no new epic.
- **A value stream**: who it serves, where it starts and ends, target flow time, its steps and the products of its
  portfolio that deliver each; moving it to another portfolio names the products that would lose their link and asks
  first. Actual flow and throughput say "Not measured yet" until the factory reads them (K13).
- **The products register and a product**: key, portfolio, owner, stage, value streams, integrations (Jira, Bitbucket,
  Target Process, Figma), budget, the teammates' spend cap and default model, an approver for each gate (people holding
  the Approver role), the teammates assigned; move to another portfolio; retire by typing its name (read-only, teammates
  unassigned), and restore within 30 days.
- **Portfolio epics**: the Kanban (Funnel, Reviewing, Analysing, Ready, Implementing, Done) with what each stage means
  and the WIP note for the portfolio chosen in the switcher, or a list ranked by WSJF. **New portfolio epic** is four
  steps (Basics, Hypothesis, Scope, Size and submit) into the Funnel, with WSJF shown as the inputs change. An epic's
  page shows its hypothesis as one sentence, outcomes, leading indicators, MVP, product epics, properties and go/no-go
  decisions; it moves one stage at a time. Analysing to Ready and Ready to Implementing open a go/no-go decision for
  lean portfolio management; a named approver decides it on the epic's page (go, or no-go with a reason). A move into
  Implementing beyond the portfolio's WIP limit is refused with the reason.
- **Product epics are drafted by teammates** once a portfolio epic is Implementing: one epic work item a product, by
  the product's Product Studio teammate, status draft, with the product's product-package approvers. They show on the
  portfolio epic's page.
- **Strategy**: a product's vision, positioning and target market, or a portfolio's roll-up; each goal with its key
  results as meters and the epics rolling up to it; the initiatives with their progress. A person adds goals and
  initiatives there.
- **The frame's portfolio switcher** lists the portfolio layer's portfolios, and Platform's portfolio budgets use them.

## What changed underneath

| Where | What |
| --- | --- |
| `src/kombuisco/store/layout.js` | The factory store's *areas*: the Product folder (`DATA_DIR/product/`) holds the portfolio layer's parts, with the one index, event log and watcher (owner decision, 2026-12-09; CHG-033). Files there without `type` (the Product app's own) are never indexed |
| `src/kombuisco/portfolio/` | `rules.js` (stages, WSJF, moves, gates, progress), `routes.js` (the `/v1` routes), `drafting.js` (the `draft-product-epics` run), `import-catalogue.js` (the one-time import), `summaries.js` (the switcher's list) |
| `src/kombuisco/approvals/routes.js` | `POST /v1/decisions/{id}/decide`; a gate kind may say what its decision does (`go-no-go` moves the epic) |
| `src/kombuisco/api/` | New routes in `openapi.yaml` (31 operations), problems `product-retired`, `confirm-needed`, `wip-limit`, `decision-pending`; a retired product's records refuse writes; a sunset product takes no new epic |
| `src/kombuisco/index.js` | The Product area, the drafting run (`teammateTask` hook), the move of K02's `products/<id>/product.md` into the register, `importCatalogue()` and `portfolios()` |
| `src/noobly.js`, `src/hosted-apps.js`, `src/shell/`, `src/routes/platform.js` | The core's Product folder and teammate hook; the import after the apps start; `host.service('portfolios')` for the switcher and Platform; the Product app's first start ignores the core's parts |
| `src/apps/product/` | The pages in `public/js/pages/portfolio-layer/`, their styles in `css/product.css`, the routes in `module.js`, Strategy in the nav, and the seed's `products.yaml`, `themes.yaml`, `portfolios.yaml`. The old Portfolios page and its objectives panel are removed |
| `src/seed/data/system/config/` | `copy.yaml` (`portfolio.*`: every word of the new pages), `shell.yaml` (Strategy) |

## How to check it

1. `npm start`, sign in, open Product → Portfolios. With an existing catalogue, its themes, portfolios, value streams,
   products, portfolio epics and objectives (as goals) are there, imported once; the log says what was imported.
2. Add a portfolio with lean portfolio management's approvers and a WIP limit of 1, a strategic theme with a measure,
   two value streams, and a product with an approver for each gate and a teammate.
3. New portfolio epic: four steps into the Funnel. Move it to Reviewing and Analysing; Ready opens a go/no-go; decide
   it as the approver; move it to Implementing (another go/no-go). Its product epics appear, drafted by the teammate.
4. A second epic to Ready, then Implementing: refused, with the WIP limit in the reason.

## Tests

- `test/kombuisco/portfolio.test.js`: WSJF, moves, gates, progress; the phase's test script end to end; retire and
  restore; themes; a value stream's move; the Product folder (legacy files untouched); K02 products moved; the import.
- `test/kombuisco/contract.test.js`: every new operation in the plan, answering as documented.
- `test/product.test.js` (the switcher), the Product app's nav and seed tests.
- `test/e2e/portfolios.spec.js` and `customers.story.js`: the new pages in a browser, with axe and phone width
  (rewritten for K09, not run yet).
- **Results, 2026-12-09.** `npm run test:host`: 651 of 654 pass; the three that fail also fail at HEAD without K09
  (`ai-service.test.js`: nooblyjs-core's `esm/index.mjs` is missing; `session.test.js`: `workRoleName` in the sign-in
  answer; `strategy.test.js` step 3: agent spend by value stream). The Product app's tests: 179 of 179. The whole
  `npm run test:apps` run was stopped by the machine running low on memory, and the e2e specs have not run.

## Open

- **The board, ideas and specs still read the catalogue's labels, and the board's "why" lines and Metrics read the old
  objectives.** Both move onto the portfolio layer in K10. Until then a product or goal made in K09 is not on the board,
  and a new objective can only be set through the Product API (the page that set them is retired).
- **People are typed as ids** on these pages (owners, approvers): no list of people is open to every role. The server
  checks each one.
- **Value stream flow** (actual flow time, throughput) is not measured yet (K13).
- **[PLACEHOLDER: the owner confirms the default scorecard]** (R8): WSJF for portfolio epics.
- An existing `data/system/config/shell.yaml` keeps its own rail: add `{ label: Strategy, route: /product/strategy,
  section: Strategy }` to its Product group to see Strategy in the sidebar.
