---
type: Design
title: 'Kraal K01 — Brand, tokens and the component library: design'
description: How the Kraal tokens, fonts, brand assets and custom elements are built as plain web components with no framework.
tags: [kraal, specs, kraal-01-brand-and-components]
---

# Kraal K01 — Brand, tokens and the component library: design

> **Status: spec written 2026-12-05.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Approach

Plain web components and ES modules, no framework and no bundler (A6, `kraal-architecture.md`). Each component is one
custom element registered from one module. Shadow DOM is used with `::part` and inherited tokens, so the same component
renders inside the frame, the side panel and a VS Code webview. The decision is recorded in an ADR under
`.claude/adr/` when K01 starts.

## Where it lives

```text
public/kraal/
  tokens.css            # --af-* (or --kr-*) for light, dark and compact
  fonts/                # bundled woff2 files and the @font-face rules
  brand/                # svg lockups and marks copied from steering/design/brand
  components/           # one file per element, e.g. status-pill.js
  components/index.js   # registers every element once
```

The frame loads `tokens.css` and `components/index.js`. Later app modules use the elements; they do not redefine them.

## Token layers

| Layer | Example | Rule |
| --- | --- | --- |
| Primitive | `--af-accent: #C2471F` | Raw value, light and dark sets |
| Semantic | `--af-status-done-bg: var(--af-teal-soft)` | What a component reads |
| Density | `--af-pad-card` | Switched by `data-density` |

Components read semantic tokens only. A VS Code webview maps `--af-bg`, `--af-surface`, `--af-ink` and `--af-border` to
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

Each element ships an axe test in `test/kraal/components.test.js` (or the Playwright suite) covering name, role, focus
and contrast in both themes. Status words are checked against their icons.

## Decisions taken in this phase

- Element prefix: `kr-` if D2 says so; the names in the brief are otherwise kept.
- Icon set: one of Bootstrap Icons 1.11 or the reference stroke set, not both.
