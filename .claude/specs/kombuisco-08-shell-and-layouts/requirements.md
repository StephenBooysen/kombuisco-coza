---
type: Requirements
title: 'Kombuis K08: shell, navigation and layouts: requirements'
description: "The frame every screen sits in: the rail in studio order, the top bar, the record page and list layouts, the three containers, and the rule that every screen reads its content from the data folder."
tags: [kombuisco, specs, kombuisco-08-shell-and-layouts]
---

# Kombuis K08: shell, navigation and layouts: requirements

> **Status: built 2026-12-08, verified by the owner 2026-12-09.** Roadmap K08 in `../kombuisco-roadmap.md`. Sources: `../../steering/kombuisco-ui-brief.md` (Navigation, Shared components, Screens); `../../steering/design-gap.md` §3 (F-18 to F-30); `../../steering/design/Main.dc.html`, `Components.dc.html`, `Tokens.dc.html` (the design). Decisions G9 (Home, Platform, no Campaigns) and the data rule (2026-12-08).

Goal: every screen in Kombuis is built on one structure and one set of layouts, matched to the new design, and every value on it comes from the data folder. This is the foundation for K09 to K17.

## R1. The rail

1. THE rail SHALL group items by studio, in this order: Home; Product; Design; Build; Ops; Security; Commons; Teammates; Console.
2. THE Home group SHALL have four items: For you, Approvals inbox, Activity, Metrics. Overview, Lifecycle and Teams & roles are removed from the rail (G9).
3. THE Ops group SHALL include Platform (environments, infrastructure changes, drift, golden paths), as the design shows it.
4. Campaigns SHALL NOT appear on the rail (G9).
5. THE rail's items, labels and order SHALL come from a data file (`system/config/shell.yaml`), so a change is made in the file and not in code. Each app's entries are checked against the file.
6. IN the side panel (360 to 420 px) the rail SHALL collapse to icons with search.

## R2. The top bar

1. THE top bar SHALL hold: a search for records, people and teammates (Ctrl K), the portfolio switcher, the "Needs you" counter, the notification centre, the spend meter ("Factory spend today $x of $y"), "Stop all runs", and the user menu.
2. SEARCH SHALL use the factory core's BM25 index (`GET /v1/search`, a new endpoint over K02's index). Results are grouped by type.
3. THE portfolio switcher SHALL list the portfolios from `product/` in the data folder. Switching SHALL set the portfolio for every studio's screens. A portfolio holds the products, objectives and epics, so the choice is a portfolio, not a product (owner decision, 2026-12-08; `gap.md` §16-11).
4. THE notification centre SHALL list the events the person follows, from `GET /v1/events` and the Commons notify feed.

## R3. Layouts

1. EVERY list screen SHALL have filters, saved views and a toggle between list, board and, where it makes sense, timeline.
2. EVERY record SHALL have a record page: front-matter fields as a properties panel, the markdown body as rich text, and tabs for Activity, Commons and Links.
3. EVERY work item SHALL show the delivery-flow breadcrumb (Product > Design > Build > Ops) with the gate it is at.
4. EVERY list, card and panel SHALL have empty, loading and error states from `kr-state`, with copy that says what will appear and who fills it.
5. A gate screen SHALL use the approval gate pattern from K05 (checks, evidence, votes, cost, Approve, Send back with a reason, what happens next).

## R4. Containers

1. EACH screen SHALL work in three containers: the side panel (360 to 420 px), a full tab (1280 px and up), and a VS Code webview that follows the editor theme.
2. THE light and dark themes SHALL come from the same tokens; density (comfortable, compact) SHALL be a setting, with compact for lists of 50 or more rows.

## R5. Data, not hardcoding

1. NO screen SHALL hardcode a record, a name, a label that is data, or sample content (owner rule, 2026-12-08). Labels that are UI text SHALL come from the brand or a copy file.
2. Each app's folders SHALL be initialised from the seed, as the rest are (CHG-019, BUG-004).
3. A test SHALL scan the screen code for the design's sample names and fail on a match.

## R6. Accessibility

1. EVERY screen SHALL meet WCAG 2.2 AA: full keyboard use, visible focus, targets of at least 24 px (44 px for primary actions), and reduced motion respected.

## R7. Existing screens

1. THE current Home items (Overview, Lifecycle, Teams & roles) and Campaigns SHALL be removed from the rail, and their pages SHALL be kept until K19 only if another screen links to them.
