---
type: Phase Summary
title: 'Kombuis K08: shell, navigation and layouts: summary'
description: What K08 built (the data-driven rail of studios, the top bar, Ctrl K search, the layouts, themes and containers), how to check it, and what is still open.
tags: [kombuisco, phases, kombuisco-08-shell-and-layouts]
---

# Kombuis K08: shell, navigation and layouts: summary

> **Status: built 2026-12-08, verified by the owner 2026-12-09.** Spec: `.claude/specs/kombuisco-08-shell-and-layouts/`
> (the design's "As built" section has the details). Only the owner marks it verified.

## What a person sees

- **A rail of studios.** Home, Product, Design, Build, Ops, Security, then the Commons, Teammates and the Factory
  Console (the Owner's), in the order of `system/config/shell.yaml`. Each studio's sidebar lists its pages in sections,
  with their badges; a studio's rail item carries the sum. Home has four items (For you, Approvals inbox, Activity,
  Metrics); Overview, Lifecycle and Teams & roles still open from links, and Campaigns is off the rail.
- **The sidebar's head and foot.** The brand and the studio's name, the portfolio switcher (a portfolio holds the
  products, objectives and epics, so the choice is a portfolio: owner decision 2026-12-08; the list is Product Studio's,
  from `GET /api/v1/shell/portfolios`; the choice is kept per person and reaches the pages as `ctx.portfolio`, with
  `ctx.onPortfolio()` to follow a change), the factory's spend card with Stop all runs (for
  those with the approve permission; read-only for others), and the person, with the user menu.
- **The top bar.** Search (Ctrl K or the button), Needs you (what waits on the person in the lifecycle and at the
  gates), and the notification centre (the host's notices and the Commons posts addressed to the person, with an
  unread dot).
- **Ctrl K.** One search over the factory core's index and the host's people, grouped by type; a record whose id is the
  whole query comes first. Arrow keys and Enter open a result: a record on the record page, a gate on the gate page, a
  person on their page.
- **Layouts** (`public/kombuisco/layouts/`): the list (filter pills with counts, search, saved views, list, board and
  timeline, compact at 50 rows), the record page (properties, the markdown body, the delivery flow for a work item, tabs
  Activity, Commons and Links), the gate page (the K05 card) and the dashboard; every one with `kr-state` for loading,
  empty and error. Home's new pages use them: `/home/records/{id}`, `/home/gates/{id}`, `/home/people/{id}`.
- **Themes and density.** Light, dark or the device's, and comfortable or compact, from the user menu, kept per person.
  The older pages follow the dark theme through the kit's tokens, mapped onto `--kr-*`.
- **Containers.** Below 860 px (a phone, the Chrome side panel at 360 to 420 px) the rail is a strip of icons with a
  search button and the studio's items a strip under it. The layouts are in the extensions too (`clients:sync`).

## What changed underneath

| Area | Change |
| --- | --- |
| Seed | `system/config/shell.yaml` and `copy.yaml` (system files; no sample content) |
| Host | `src/shell/` (the frame page, `/api/v1/shell` with `rail` and `copy`, `/api/v1/shell/frame`, `/api/v1/shell/notices`); `GET /api/v1/home/people/{id}`; `/kombuisco-client/` served |
| Browser | `public/js/frame/` and `public/css/frame.css` replace the kit's frame; Home routes for records, gates and people |
| Factory API | `GET /v1/search` gains `groups`, `types`, `per_group` and people; `GET /v1/records/{id}` and `/activity` (in `openapi.yaml`) |
| Components | `kr-budget-card readonly`; `kr-approval-gate no-undo no-delegate`; `lib/markdown.js` |
| Status cards | An app's card shows in the sidebar only when `pinned: true` (Home's first week) |

## How to check it

1. `npm run seed:blank -- --owner you@example.com`, `npm start`, sign in: the rail shows the nine studios in order; each
   list shows its empty state; no sample name appears.
2. With the sample story (`npm run test:e2e` serves it, or `node test/e2e/serve.js`): the rail is the same; press Ctrl K
   and type `EP-031`, then `same-day delivery slots`: both find the epic, and Enter opens its record page.
3. Open the user menu: Dark and Compact apply at once and stay after a reload.
4. Narrow the window to 400 px: the rail becomes a strip with search.

## Tests

- New: `test/frame.test.js` (the rail, the frame model, the layouts' functions, the markdown body),
  `test/kombuisco/search-and-records.test.js`, `test/no-design-sample-names.test.js` (with
  `test/fixtures/design-sample-names.txt`), K08 cases in `test/shell.test.js` and `test/blank.test.js`, the contract
  plan, and `test/e2e/frame.spec.js` (Ctrl K, the record, gate and person pages, the side panel, dark and compact, the
  notification centre, axe throughout). `test/e2e/shell.spec.js` walks every studio and every sidebar item.
- Updated for the new frame: `shell.spec.js`, `home.spec.js`, `people.spec.js`, `team-chat.spec.js`,
  `infrastructure.story.js`, `software-factory.story.js`.
- Results: see "Open" below.

## Open

- **The Software Factory can't load here**, before and after K08: its harness (`nooblyjs-apps-ai-harness`, a `file:`
  dependency outside this repository) can't resolve `nooblyjs-core`. The Factory shows as Unavailable, so its tests and
  stories fail, and `blank.test.js`'s "every main page answers" and "nothing on disk is sample content" with them. Not a
  K08 change; it needs the harness's dependencies installed.
- **BUG-008** fixed on the way: the e2e host ignored its list of apps.
- The portfolio switcher reads Product Studio's catalogue (`product/catalogue.yaml`) until K09 writes `product/portfolios/`.
- Names in a record's properties are ids (`lerato-m`) until the record page can ask who they are.
- Undo and Delegate on the gate card are hidden on the portal's gate page until there is a server action for them.
