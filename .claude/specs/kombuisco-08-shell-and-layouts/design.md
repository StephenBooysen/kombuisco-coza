---
type: Design
title: 'Kombuis K08: shell, navigation and layouts: design'
description: How the frame reads its rail, top bar and layouts from data files and how screens use the shared layouts and components.
tags: [kombuisco, specs, kombuisco-08-shell-and-layouts]
---

# Kombuis K08: shell, navigation and layouts: design

> **Status: built 2026-12-08, verified by the owner 2026-12-09.** Requirements in `requirements.md`; tasks in `tasks.md`; what was built in `.claude/phases/kombuisco-08-summary.md`.

## The frame

The host still owns the frame (the hosted-app contract in the shared rules). K08 changes what the frame reads, not who owns it. The rail, the top bar and the page layouts are data-driven.

```mermaid
flowchart TB
  F[Host frame] --> R[Rail from system/config/shell.yaml]
  F --> T[Top bar: search, portfolio switcher, Needs you, notifications, spend, Stop all runs, user menu]
  F --> P[Page]
  P --> L[Layout: list | board | timeline | record page | gate page]
  L --> C[Components K01]
  L --> D[(Store via /v1)]
```

## Data files

- `system/config/shell.yaml`: the rail order and items, each with its studio group, its route, its icon key, and the roles that may see it. Items with no role are visible to all.
- `system/config/copy.yaml`: UI text that is not data (button labels, empty-state copy). Screens read it; they do not hardcode it.
- The portfolios (`product/portfolios/`, written by K09): the list the portfolio switcher shows. A portfolio holds the products, objectives and epics, so the frame's choice is a portfolio (owner decision, 2026-12-08). Until K09, the switcher lists Product Studio's catalogue (`product/catalogue.yaml`), through `host.service('product').portfolios()` and `GET /api/v1/shell/portfolios`.

## Layouts

| Layout | Used for |
| --- | --- |
| List | Every list screen, with filters, saved views and the list/board/timeline toggle |
| Board | Kanban by stage or status (`kr-kanban`) |
| Timeline | Roadmap and release views (K10), the line (K12) |
| Record page | Any record: properties panel, markdown body, tabs Activity, Commons, Links |
| Gate page | Any approval gate, with the K05 card |
| Dashboard | Home, Metrics, Operations, Security overview: panels and tiles from the API |

## Containers

The same markup works in the side panel and the full tab, using the container query on the width. The VS Code webview uses the same components with the editor's theme mapped to the tokens (K01).

## Search

`GET /v1/search?q=&types=` queries the factory core's in-memory BM25 index (K02) and returns hits grouped by record type, people and teammates. The index is already built; K08 adds the endpoint and the top-bar UI.

## Verification

- A test loads `shell.yaml` and asserts the rail order against the spec.
- A static test scans `public/js/pages/**` for the design's sample names (listed in `test/fixtures/design-sample-names.txt`) and fails on a match.
- A test with an empty data folder and a seeded one shows each layout's empty and filled states.

## As built (2026-12-08)

### Who draws the frame

nooblyjs-core's frame (`/ui/js/frame.js`) draws a rail of apps and an app's own navigation. Kombuis's rail is a rail of
studios, each listing pages of several apps, with the brand on it, so the host now draws the frame itself. It is still
the host's: only the drawing moved from the shared kit into this repository. Core's `createShell()` still
keeps the list of apps, each person's view of them (`appsFor`) and their status (`statusFor`).

```mermaid
flowchart LR
  S[shell.yaml] --> K[src/shell/index.js]
  C[copy.yaml] --> K
  A[core createShell: apps, appsFor, statusFor] --> K
  K -->|GET /api/v1/shell: person, apps, rail, copy| B[public/js/frame/frame.js]
  K -->|GET /api/v1/shell/frame: spend, Needs you| B
  K -->|GET /api/v1/shell/notices| B
  K -->|GET /api/v1/shell/portfolios| B
  V[/v1: search, products, approvals, records, commons posts/] --> B
  B --> P[App pages and the layouts]
```

- **Server.** `src/shell/rail.js` (pure): `parseShell` reads the file and names what is wrong with it; `checkRail` lists
  items no app serves and app pages on no studio (logged at start); `railFor` gives one person's rail. An item names a
  page by its full path; the app that serves it is the one with the longest mount path, and its nav row gives the icon,
  the badge and the permission (a row the person may not see drops the item). Items of an app that is not installed or
  is unavailable stay, marked. A group with no item left is not drawn. `src/shell/index.js` reads `shell.yaml` and
  `copy.yaml` from the data folder at each request (the seed's copy when the data folder's can't be read; `copy.yaml` is
  merged line by line over the seed's) and serves `src/shell/frame.html` with the brand.
- **Browser.** `public/js/frame/`: `frame.js` (routing, chrome, preferences), `chrome.js` (the rail, the sidebar, the top
  bar, the user menu), `search.js` (Ctrl K), `notices.js` (the notification centre), `model.js` (pure: the current
  studio and item, badges, words), `prefs.js` (theme, density, product per person, in this browser) and `v1.js` (the
  Factory API with the session cookie and CSRF). `public/css/frame.css` maps the kit's tokens onto the `--kr-*` tokens in
  the dark theme, so the older pages follow it too.

### Placement

The design puts the switcher (a portfolio switcher here: §16-11), the factory's spend card (with Stop all runs for those with the approve
permission) and the person at the top and foot of the studio's sidebar, and search, Needs you and the notifications in
the top bar; the frame follows it. Apps' sidebar status cards are no longer shown, except a card an app marks
`pinned: true` (Home's first-week "Getting started"). Below 860 px (phones, and the Chrome side panel at 360 to 420 px)
the rail is a strip of icons with a search button, the studio's items a strip under it, and the person's menu moves to
the top bar.

### Endpoints added

| Endpoint | For |
| --- | --- |
| `GET /api/v1/shell` (now with `rail` and `copy`), `/api/v1/shell/frame`, `/api/v1/shell/notices`, `/api/v1/shell/portfolios` (the switcher: each portfolio's id, name, products and value streams) | The frame |
| `GET /v1/search?q=&types=&per_group=` (now with `groups`, and people from the host) | Ctrl K |
| `GET /v1/records/{id}`, `GET /v1/records/{id}/activity` | The record page |
| `GET /api/v1/home/people/{id}` | A person from a search result |

A record whose id is the whole query comes first in a search. People come from the host (`createKombuisCo({ searchPeople })`).

### Layouts

`public/kombuisco/layouts/` (`list.js`, `record.js`, `gate.js`, `dashboard.js`, `layouts.css`) uses the `kr-` elements
only and is copied into the extensions by `npm run clients:sync`, so the side panel and the VS Code webviews draw the
same layouts. The host serves the clients' shared library at `/kombuisco-client/`, beside `/kombuisco/` as in the
extensions, so the portal's gate page uses the same `gateView()`. `kr-approval-gate` gained `no-undo` and `no-delegate`
for a page with no action behind those buttons. Home has three new pages on the layouts: `/home/records/{id}`,
`/home/gates/{id}` and `/home/people/{id}`.
