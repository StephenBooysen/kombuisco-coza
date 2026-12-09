---
type: Requirements
title: 'Kombuis K09: Product Studio, the portfolio layer: requirements'
description: Strategy, strategic themes, value streams, portfolios, the products register and portfolio epics with lean portfolio management, in the product's data folder.
tags: [kombuisco, specs, kombuisco-09-product-portfolio-layer]
---

# Kombuis K09: Product Studio, the portfolio layer: requirements

> **Status: built 2026-12-09, waiting for the owner's review** (`../../phases/kombuisco-09-summary.md`; where the build differs, the design's "As built"). Roadmap K09. Sources: `../../steering/kombuisco-product-studio.md` (Strategy, Portfolio and record hierarchy, Prioritisation); `../../steering/design/gap.md` §5 (P-01, P-14 to P-19); design artboards `P-Strategy`, `P-Portfolios`, `P-PortfolioEpics`, `P-EpicCreate`, `P-Products`, `P-ProductEdit`, `P-ThemeEdit`, `P-ValueStreamEdit`. Decision G6 (in scope, 2026-12-08); CHG-017 and CHG-018.

Goal: the layer above the product's work. It says why the product exists, which value it delivers, which portfolio carries it, and how portfolio epics move from an idea to delivery.

## R1. Strategy

1. EACH product SHALL have a vision, a positioning statement and a target market (PM-STR-01). These are the product's own, entered in its Strategy screen (CHG-017).
2. GOALS SHALL have measurable key results shown as progress meters, and SHALL belong to a product or a portfolio (PM-STR-03).
3. INITIATIVES SHALL link to goals; their progress SHALL roll up from linked epics (PM-STR-04).
4. THE Strategy screen SHALL show goals, their initiatives and progress on one page (PM-STR-05).

## R2. Strategic themes

1. A STRATEGIC THEME SHALL have a name, what success looks like, a horizon (for example FY27), an executive owner, a status (Proposed, Active, Achieved, Retired) and measures with a baseline, a target and the current value.
2. A theme SHALL list the portfolios that support it (Supports, Does not support).
3. A retired theme SHALL stay in history and on past releases, but SHALL NOT be assigned to new work.

## R3. Value streams

1. A VALUE STREAM SHALL belong to one portfolio, have a name, who it serves, when it starts and ends, and a target flow time.
2. A value stream SHALL have ordered steps. Each step SHALL name the products that deliver it, or none for a manual or partner step.
3. THE value stream SHALL show the actual flow time over the last 30 days and the throughput, where the factory can read them.
4. Moving a stream to another portfolio SHALL unlink its products from other portfolios, with a warning.

## R4. Portfolios

1. A PORTFOLIO SHALL have an owner, a budget for the year, the products it groups, its value streams and the strategic themes it supports.
2. A product SHALL belong to one portfolio. Its value-stream links are shown on the portfolio page.
3. THE frame's portfolio switcher (K08) SHALL list these portfolios, with their products, objectives and epics, once K09 writes them; until then it lists Product Studio's catalogue (owner decision, 2026-12-08: the switcher picks a portfolio, not a product).

## R5. Products register

1. EACH product SHALL have a key (used as the prefix for records and branches), an owner, a lifecycle stage (Discovery, In build, Live, Sunset, Retired), a budget for the year, a daily teammate spend cap, and a default model (Haiku, Sonnet or Opus).
2. EACH product SHALL have gate approvers for each gate: product package, design package, build package and go-live. Every gate SHALL have at least one person.
3. A product SHALL list its integrations (Jira, Bitbucket, Target Process, Figma) with their health (K06), its environments (K13), and the teammates assigned to it.
4. A product SHALL be moved to another portfolio, or retired. Retiring makes its records read-only and unassigns its teammates; restoring is possible for 30 days.

## R6. Portfolio epics and lean portfolio management

1. A PORTFOLIO EPIC SHALL have a hypothesis in the template For, Who, The, Is a, That, Unlike, Our solution; business outcomes; leading indicators; an MVP; a size (S to XL); and a WSJF score.
2. A portfolio epic SHALL move through Captured, Reviewing, Analysing, Ready, Implementing and Done. Its epic owner writes the hypothesis in Reviewing; a lean business case and MVP are made in Analysing.
3. Moving from Analysing to Ready, and from Ready to Implementing, SHALL open a **go/no-go decision** for lean portfolio management. Only the decided approvers may decide.
4. A portfolio SHALL have a WIP limit on Implementing (the design uses 3). A move that exceeds it SHALL be refused with the reason.
5. Product teams SHALL see a portfolio epic only once it is Implementing. Approved epics SHALL cause teammates to draft product epics, one per product.

## R7. Epic create

1. The new portfolio epic wizard SHALL have four steps: Basics (title, owner, portfolio, strategic themes, value streams), Hypothesis, Scope (products touched), Size and submit. It SHALL enter the Funnel.

## R8. Scoring

1. THE scorecard default for portfolio epics SHALL be WSJF. The default method for ideas is set in K10. [PLACEHOLDER: the owner confirms the default scorecard method.]

## R9. Data

1. Every record above SHALL live in the product's folder (`product/`), as markdown with front matter, through the store library. Screens SHALL read them from the API (owner rule, 2026-12-08).
2. The seed SHALL create the empty index files (`product/products.yaml`, `product/themes.yaml`, `product/value-streams/`, `product/portfolios/`) with no sample content.
