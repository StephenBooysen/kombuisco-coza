---
type: Task List
title: 'KombuisCo K01 — Brand, tokens and the component library: tasks'
description: The task list and test script for KombuisCo K01, the brand, tokens and shared web components.
tags: [kombuisco, specs, kombuisco-01-brand-and-components]
---

# KombuisCo K01 — Brand, tokens and the component library: tasks

> **Status: built 2026-12-05, waiting for the owner's review; task 2 is partly open (the frame's brand, see below).** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [x] 1. D2 and D3 decided: prefix `kr-`, all names KombuisCo. Recorded in `.claude/adr/ADR-002-kombuisco-web-components.md`. _Part 0_
- [~] 2. Copy the brand assets and favicon set into `public/kombuisco/brand/` (done, with `<kr-mark>` drawn from the construction); wire the lockup and mark into the frame (open: the frame is drawn by `nooblyjs-core`, see Open below). _R1_
- [x] 3. Bundle the fonts (`public/kombuisco/fonts/`, with licences); `@font-face` rules in `tokens.css`; the e2e spec checks every font request is same-origin. _R2.1_
- [x] 4. Write `tokens.css` (light, dark, compact, VS Code) from the reference CSS; theme switch tested in Node and the browser. _R2.2 to R2.5_
- [x] 5. Build the primitive elements: `status-pill`, `severity-badge`, `model-badge`, `cost-meter`, `state` (plus `kr-icon`, `kr-mark`). _R3_
- [x] 6. Build the people and teammate elements: `teammate-chip`, `human-chip` (attribute `job`, not `role`: ADR-002), `avatar-stack`, `vote`. _R3_
- [x] 7. Build the record elements: `record-card`, `run-card`, `run-stepper`, `flow-breadcrumb`, `trace-chain`. _R3_
- [x] 8. Build the gate elements: `approval-gate` (full and compact, all five states), `readiness-checks`, `evidence-pack`. _R3_
- [x] 9. Build the list elements: `list-toolbar`, `data-table`, `kanban`, `properties`, `markdown-editor`. _R3_
- [x] 10. Build the remaining elements: `commons-post`, `sync-badge`, `diff-viewer`, `budget-card`, `kill-switch`. _R3_
- [x] 11. Container queries in the block elements; the gallery's side-panel width (380 px) and the e2e check at 380 px and 1280 px. The rail hiding below 860 px belongs to the app shell (Open). _R5_
- [x] 12. Accessibility: focus ring, targets, reduced motion; axe in light and dark, comfortable and compact, full and panel width. _R4_
- [x] 13. `/dev/kombuisco` built from `components/manifest.json`, every state of `Components.html` (R6.1 as changed: `/dev/styleguide` stays the NooblyJS kit's page until K17). _R6.1_
- [x] 14. No reference sample strings in `public/` or `src/` outside the seed; the gallery's samples follow the Acme seed story; a test guards it. _R6.2_
- [~] 15. `test/kombuisco/components.test.js` (18 tests) and `test/e2e/kombuisco.spec.js` (6 tests) green. Root `npm test` has failures from before K01 (see the summary). _All_
- [x] 16. Summary in `.claude/phases/kombuisco-01-summary.md`; stopped for the owner's review. _Working agreement_

## Open

- **The frame's brand (R1.1, R1.3).** The top bar, tab titles ("NooblyJS"), logo and favicon are drawn by `nooblyjs-core`
  (`public/ui/frame.html`, `js/frame.js`, `js/shell.js`), a separate repo. Either `createShell()` takes a brand option
  (name, lockup, favicon set) and the host passes KombuisCo's, or the frame waits for the KombuisCo app shell (brief §6: 64 px top
  bar, 248 px rail with groups, budget card, side-panel shell), which no phase holds yet. The owner decides; see the summary.

## Test script

1. Open `/dev/kombuisco` in light and dark, compact and comfortable: every element shows every state in `Components.html`.
2. Run axe on the styleguide: no violations.
3. Resize to 380 px and to 1280 px: the layout holds at both.
4. Turn on reduced motion: the live pulse and the shimmer stop.
