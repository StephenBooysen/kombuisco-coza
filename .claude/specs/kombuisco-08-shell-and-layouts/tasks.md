---
type: Task List
title: 'Kombuis K08: shell, navigation and layouts: tasks'
description: The task list and test script for K08, the data-driven rail, top bar, layouts and containers.
tags: [kombuisco, specs, kombuisco-08-shell-and-layouts]
---

# Kombuis K08: shell, navigation and layouts: tasks

> **Status: built 2026-12-08, verified by the owner 2026-12-09** (`.claude/phases/kombuisco-08-summary.md`). `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [v] 1. `system/config/shell.yaml` and `copy.yaml` in the seed (system files; no sample content). _R1.5, R5.1_
- [v] 2. Rail reads `shell.yaml` in the studio order; Home has four items; Campaigns removed. _R1.1 to R1.4, R7_
- [v] 3. Rail collapses to icons with search in the side panel. _R1.6_
- [v] 4. `GET /v1/search` over the BM25 index, grouped by type; permission-filtered. _R2.2_
- [v] 5. Top bar: search (Ctrl K), portfolio switcher (a portfolio, not a product: owner decision 2026-12-08), Needs you, notification centre, spend meter, Stop all runs, user menu. _R2.1, R2.3, R2.4_
- [v] 6. List layout with filters, saved views and the list/board/timeline toggle. _R3.1_
- [v] 7. Record page layout: properties, markdown body, tabs Activity, Commons, Links. _R3.2_
- [v] 8. Delivery-flow breadcrumb on work items. _R3.3_
- [v] 9. Gate page layout using the K05 card. _R3.5_
- [v] 10. Empty, loading and error states on every list through `kr-state`. _R3.4_
- [v] 11. Light and dark themes; density setting; compact for 50 or more rows. _R4.2_
- [v] 12. Containers: side panel, full tab, VS Code webview. _R4.1_
- [v] 13. Static test: no hardcoded sample names in `public/js/pages/**`. _R5.3_
- [v] 14. Accessibility pass on the shell with axe and keyboard-only checks. _R6_
- [~] 15. Root `npm test` and `npm run test:e2e` green; stop for the owner's review. K08's own tests pass (unit, API, contract, e2e `frame.spec.js` and `shell.spec.js`). What still fails failed before K08, for reasons outside it: the Software Factory can't load its harness (`nooblyjs-apps-ai-harness` can't resolve `nooblyjs-core`), so its tests and stories fail; see the phase summary.

**Test script.** Empty the data folder and load the app: the rail shows the nine groups in order, each list shows its empty state, and no sample name appears. Seed the folder: the rail is unchanged, the lists fill from the store, and Ctrl K finds a record by ID and by title.
