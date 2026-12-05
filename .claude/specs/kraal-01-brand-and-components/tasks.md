---
type: Task List
title: 'Kraal K01 — Brand, tokens and the component library: tasks'
description: The task list and test script for Kraal K01, the brand, tokens and shared web components.
tags: [kraal, specs, kraal-01-brand-and-components]
---

# Kraal K01 — Brand, tokens and the component library: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Decide D2 (prefix, names) and D3 (clients) with the owner; record in an ADR under `.claude/adr/`. _Part 0_
- [ ] 2. Copy the brand assets and favicon set into `public/kraal/brand/`; wire the lockup and mark into the frame. _R1_
- [ ] 3. Bundle the fonts; add `@font-face` rules; confirm no request leaves the host for fonts. _R2.1_
- [ ] 4. Write `tokens.css` (light, dark, compact) from the reference CSS; test the theme switch. _R2.2 to R2.5_
- [ ] 5. Build the primitive elements: `status-pill`, `severity-badge`, `model-badge`, `cost-meter`, `state`. _R3_
- [ ] 6. Build the people and teammate elements: `teammate-chip`, `human-chip`, `avatar-stack`, `vote`. _R3_
- [ ] 7. Build the record elements: `record-card`, `run-card`, `run-stepper`, `flow-breadcrumb`, `trace-chain`. _R3_
- [ ] 8. Build the gate elements: `approval-gate` (full and compact), `readiness-checks`, `evidence-pack`. _R3_
- [ ] 9. Build the list elements: `list-toolbar`, `data-table`, `kanban`, `properties`, `markdown-editor`. _R3_
- [ ] 10. Build the remaining elements: `commons-post`, `sync-badge`, `diff-viewer`, `budget-card`, `kill-switch`. _R3_
- [ ] 11. Container queries and the 360 px, 860 px and 1280 px breakpoints. _R5_
- [ ] 12. Accessibility: focus ring, targets, reduced motion; axe tests in both themes. _R4_
- [ ] 13. `/dev/styleguide` built from `components/manifest.json`, every state of `Components.html`. _R6.1_
- [ ] 14. Remove or move sample-data strings out of the frame. _R6.2_
- [ ] 15. Root `npm test` green; `npm run test:e2e` styleguide spec green. _All_
- [ ] 16. Summary and stop for the owner's review. _Working agreement_

## Test script

1. Open `/dev/styleguide` in light and dark, compact and comfortable: every element shows every state in `Components.html`.
2. Run axe on the styleguide: no violations.
3. Resize to 380 px and to 1280 px: the layout holds at both.
4. Turn on reduced motion: the live pulse and the shimmer stop.
