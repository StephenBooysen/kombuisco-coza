---
type: Phase Summary
title: 'KombuisCo K01 — Brand, tokens and the component library: summary'
description: 'The summary of KombuisCo K01: the --kr-* tokens, bundled fonts, brand assets, icon set and 29 kr- custom elements, the /dev/kombuisco gallery, its tests, and what is open.'
tags: [kombuisco, phases, kombuisco-01-brand-and-components]
---

# KombuisCo K01 — Brand, tokens and the component library: summary

> **Built 2026-12-05, waiting for the owner's review.** Spec: `.claude/specs/kombuisco-01-brand-and-components/`. Decision
> record: `.claude/adr/ADR-002-kombuisco-web-components.md`. Roadmap: `.claude/specs/kombuisco-roadmap.md` K01.

## What was built

- **Tokens** (`public/kombuisco/tokens.css`): the brief §5 colours as `--kr-*` in light and dark, role tokens the elements
  read, density (comfortable and compact change only `--kr-pad-card`, `--kr-row-y`, `--kr-gap` and `--kr-body`), type,
  space, radius, depth and the eight teammate avatar grounds. Dark mode switches on `[data-theme="dark"]` (on any
  element), `prefers-color-scheme` and the VS Code body class, which also maps ground, surface, ink and border to
  `--vscode-*`.
- **Fonts** (`public/kombuisco/fonts/`): Bricolage Grotesque 700 and 800, Figtree 400 to 700, JetBrains Mono 400 and 500, with
  their licences, declared in `tokens.css`. Nothing loads from a CDN.
- **Brand** (`public/kombuisco/brand/`): the mark, dark and mono marks, the lockup and the favicon set (manifest paths fixed
  for `/kombuisco/brand/favicon/`). `<kr-mark>` draws the mark from its construction, so it follows the theme.
- **Icons** (`public/kombuisco/icons.js`): the 74 stroke icons of the reference screens, by name.
- **29 elements** (`public/kombuisco/components/`, one file each, registered by `index.js`, listed in `manifest.json`): the 27
  of brief §7 plus `kr-icon` and `kr-mark`. Each renders into an open shadow root from a pure `render()` function and
  announces actions as `kr-*` events; none fetches or decides. The approval gate covers review, send back (a required
  reason), approved (handover with Undo for 30 seconds), sent back and blocked (a failing must-pass check disables
  Approve and says why), in full and compact form.
- **Gallery** (`/dev/kombuisco`, development sign-in only): every element in every state the manifest lists, with Theme,
  Density and Width (full tab or side panel 380 px) switches and an event log that plays the gate's actions back. The
  samples follow the Acme Retail seed story (PRD-031) and the seed's people.

## Tests

| Test | Covers | Result |
| --- | --- | --- |
| `test/kombuisco/components.test.js` (18) | manifest against brief §7; a specimen per state; status word and icon and tone; escaping and unsafe links; icon-only buttons named; no global attribute names; gate blocking and send-back reason; flow breadcrumb; the mark's gap and teal posts; light and dark token sets; compact density; every `var(--kr-*)` declared; fonts bundled; focus ring, targets, reduced motion; brand assets; no emoji; no reference sample strings | pass |
| `test/e2e/kombuisco.spec.js` (6) | every element renders; axe (WCAG 2.2 AA) in light and dark, comfortable and compact, full and side-panel width; two-column gate at full width, no sideways scroll at 1280 and 380 px, the stepper turns vertical; reduced motion stops pulse and shimmer; fonts same-origin only; send back needs a reason; kill switch asks first with focus on Cancel | pass |
| `test/kit.test.js` | the gallery's stylesheet is scoped under `[data-module="dev"]` | pass |

Run them with `node --test test/kombuisco/components.test.js` and
`npx playwright test -c test/e2e/playwright.config.js kombuisco.spec.js`.

**Root `npm run test:host`.** Three tests failed before K01 started and still fail, for reasons outside it: the OKF index
and the shared-rules copy (both point at the documents removed under D1), and `test/strategy.test.js` step 3 (a budget
by value stream). K01 adds no failure.

## Test script (spec)

1. Open `/dev/kombuisco`; switch Light and Dark, Comfortable and Compact: every element shows every state of `Components.html`.
2. Axe on the gallery: no violations (automated in `kombuisco.spec.js`).
3. Width "Side panel 380 px", and a 380 px and a 1280 px window: the layout holds.
4. Turn on reduced motion: the live pulse beside Bo and the loading skeleton stop.

## Changes to the spec

- The gallery is `/dev/kombuisco`, not `/dev/styleguide` (R6.1): `/dev/styleguide` documents the NooblyJS kit every hosted app
  uses today and has its own e2e test; it gives way in K17.
- `<kr-human-chip>` takes `job`, not `role` (R3.5): `role` on the element is read as an ARIA role and failed axe.
- The icon set is the reference stroke set (R3.3).

## Open, for the owner

1. *Done by CHG-001 (2026-12-05): the frame takes a brand and says KombuisCo.* **The frame's brand (R1.1, R1.3).** Tab titles still read "… · NooblyJS" and the rail logo and favicon are NooblyJS's,
   because `nooblyjs-core` (a separate repo) draws the frame. Two ways: (a) add a brand option to `createShell()`
   (name, lockup, favicon set) and pass KombuisCo's from `src/noobly.js`, a small change in `nooblyjs-core`; or (b) leave the
   frame alone until the KombuisCo app shell is built (brief §6: 64 px top bar, 248 px rail with the nine groups, budget
   card, side-panel shell), which no phase holds yet. Recommendation: (a) now, and add the app shell as a phase between
   K01 and K08 (the brief's build order step 3).
2. **The rail below 860 px (R5.2)** belongs to that app shell.
3. **The markdown editor** is a markdown textarea with revision, save state and the stale banner; a rich-text editor
   (brief §7) needs a decision on how much editing to build without a library.
4. Still open from Part 0: D7 (SSE or socket.io), the rest of D9, the Security Lead's name, and whether the starting
   teammates keep the brief's names (the gallery uses them as sample data only).
