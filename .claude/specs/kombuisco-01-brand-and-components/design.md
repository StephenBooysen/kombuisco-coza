---
type: Design
title: 'KombuisCo K01 — Brand, tokens and the component library: design'
description: How the KombuisCo tokens, fonts, brand assets and custom elements are built as plain web components with no framework.
tags: [kombuisco, specs, kombuisco-01-brand-and-components]
---

# KombuisCo K01 — Brand, tokens and the component library: design

> **Status: built 2026-12-05 (ADR-002).** Requirements in `requirements.md`; tasks in `tasks.md`.

## Approach

Plain web components and ES modules, no framework and no bundler (A6, `kombuisco-architecture.md`). Each component is one
custom element registered from one module. Shadow DOM is used with `::part` and inherited tokens, so the same component
renders inside the frame, the side panel and a VS Code webview. The decision is recorded in an ADR under
`.claude/adr/` when K01 starts.

## Where it lives

```text
public/kombuisco/
  tokens.css            # --kr-* for light, dark, compact and VS Code, and the @font-face rules
  fonts/                # bundled woff2 files and their licences
  brand/                # svg marks and lockup, favicon/ set, copied from steering/design/brand
  icons.js              # the 74 stroke icons of the reference screens
  lib/                  # base.js (KrElement), styles.js (shared CSS), avatars.js, format.js, vocab.js
  components/           # one file per element, e.g. status-pill.js
  components/index.js   # registers every element once
  components/manifest.json
public/js/pages/dev/kombuisco.js, kombuisco-samples.js   # the gallery at /dev/kombuisco and its sample data
```

A page loads `tokens.css` and `components/index.js`. Later app modules use the elements; they do not redefine them.

## Token layers

| Layer | Example | Rule |
| --- | --- | --- |
| Theme colour | `--kr-accent: #C2471F` | Raw value, light and dark sets |
| Role | `--kr-tone-ok-bg: var(--kr-teal-soft)` | What a component reads; redeclared wherever a theme is set |
| Density | `--kr-pad-card` | Switched by `data-density` |

Components read role tokens and the theme colours. A VS Code webview maps `--kr-bg`, `--kr-surface`, `--kr-ink` and `--kr-border` to
`--vscode-*` variables and keeps the accent and status colours.

## Component contract

Every element documents: attributes, slots, parts, states, and the events it fires. The styleguide page is generated
from a manifest (`components/manifest.json`), so a missing state is visible.

```mermaid
flowchart LR
  T[tokens.css] --> C[components/*.js]
  F[fonts] --> T
  C --> S[/dev/styleguide]
  C --> A[App modules: Product, Design, Build, Ops, Security]
  C --> X[Chrome side panel and VS Code webview]
```

## Accessibility checks

`test/kombuisco/components.test.js` runs every element's `model()` and `render()` in Node: status words and icons, escaping,
icon-only buttons, tokens, fonts, the mark's construction. `test/e2e/kombuisco.spec.js` runs axe on `/dev/kombuisco` in light and
dark, comfortable and compact, full and side-panel width, and checks reduced motion, 380 px and same-origin fonts.

## Decisions taken in this phase

- Element prefix: `kr-` (D2).
- Shadow DOM with `::part`, inherited tokens, render as a pure function, actions as `kr-*` events (ADR-002).
- Icon set: the reference stroke set, not Bootstrap Icons (ADR-002).
- The gallery is `/dev/kombuisco`; `/dev/styleguide` keeps the NooblyJS kit until K17.
