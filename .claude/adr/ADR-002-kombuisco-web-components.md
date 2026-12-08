---
type: Architecture Decision Record
title: 'ADR-002: KombuisCo elements are kr- custom elements with Shadow DOM and inherited tokens'
description: How the KombuisCo component library is built (K01) - the kr- prefix, Shadow DOM with ::part, --kr-* tokens that inherit, the reference stroke icon set, and elements that announce actions instead of calling the API.
tags: [kombuisco, adr, kombuisco-01-brand-and-components, components]
---

# ADR-002: KombuisCo elements are `kr-` custom elements with Shadow DOM and inherited tokens

- **Status:** Accepted
- **Date:** 2026-12-05
- **Deciders:** Stephen Booysen (D2, D3 in `.claude/specs/kombuisco-roadmap.md`)
- **Affects:** `public/kombuisco/` (tokens, fonts, brand, icons, `lib/`, `components/`), `/dev/kombuisco`, every later KombuisCo phase
  (K04 to K16 build their screens from these elements), the Chrome side panel and VS Code webview (K07)
- **Docs updated:** `.claude/specs/kombuisco-01-brand-and-components/` (requirements R3.3, R6.1; design; tasks),
  `.claude/specs/kombuisco-roadmap.md`

## Context

The KombuisCo design brief (`.claude/steering/design/KOMBUISCO-DESIGN-BRIEF.md` §3) asks for one set of shared components as
standard custom elements, with CSS custom properties as tokens, and leaves two choices open: Shadow DOM with `::part`
and token inheritance, or light DOM with scoped class names; and the reference stroke icons or Bootstrap Icons 1.11. The
same elements must render in three containers: the full tab, the 360 to 420 px side panel and a VS Code webview. The
stack rules (`CLAUDE.md`) allow no framework, no bundler and no build step.

The NooblyJS frame's UI kit (`nooblyjs-core/public/ui/`) already styles light-DOM markup with global class names
(`.btn`, `.pill`, `.card`), and every hosted app's CSS is scoped under `[data-module]`. KombuisCo elements will sit inside
that frame until the frame itself moves to KombuisCo (K17).

## Decision

1. **Prefix `kr-`, tokens `--kr-*`** (D2). The brief's `af-` names become `kr-`; `--af-bg` becomes `--kr-bg`.
2. **Shadow DOM, open, with `::part`.** Each element renders into its own shadow root and adopts two constructable
   stylesheets: the shared one (`lib/styles.js`, the reference stylesheet's classes) and its own. Shadow DOM keeps the
   UI kit's global classes and the hosted apps' CSS out of the elements, and theirs out of the page. Pages restyle an
   element through its `part` names only.
3. **Tokens inherit; themes are attributes.** `tokens.css` declares three layers on `:root` and on any element carrying
   `data-theme` or `data-density`: theme colours (light and dark), roles that components read (`--kr-tone-ok-bg`,
   `--kr-diff-add-bg`…) and density. Dark mode comes from `[data-theme="dark"]`, `prefers-color-scheme` or the VS Code
   body class, which also maps ground, surface, ink and border to `--vscode-*`. Roles are redeclared wherever a theme is
   set, so a light panel inside a dark page resolves its own colours.
4. **One icon set: the reference screens' stroke icons** (24 viewBox, 1.8 stroke, round caps, `currentColor`), 74 of
   them, extracted once into `public/kombuisco/icons.js`. They match the screens exactly and need no font or sprite.
5. **Elements present; they never fetch or decide.** Simple values are attributes; structured values are `.data` (or a
   child `<script type="application/json">`). Actions are announced as bubbling, composed `kr-*` events
   (`kr-approve`, `kr-send-back`, `kr-kill`…), and the page calls the API and sets the next `state`. The server
   enforces governance (people approve and merge; K05); an element cannot.
6. **Render is a pure function.** Each module exports `render(model)` returning a string, and the base class
   (`lib/base.js`) only wires attributes, data and events around it. Node tests run every element's `model()` and
   `render()` without a browser; Playwright and axe check the browser half.
7. **No attribute names that HTML or ARIA own.** The brief's `role` on `<kr-human-chip>` is `job`, because `role` on
   the host element is read as an ARIA role.

## Consequences

- One file per element under `public/kombuisco/components/`, registered once by `components/index.js`; `manifest.json`
  lists each element's attributes, slots, data, events and states, and drives the gallery at `/dev/kombuisco` and the tests.
- Fonts are bundled in `public/kombuisco/fonts/` and declared in `tokens.css`; a page loads `tokens.css` and
  `components/index.js` and nothing else.
- Global page CSS cannot reach inside an element. That is the point, but it means a missing variant is added to the
  element, not patched from outside.
- Labels and the elements they name must live in the same shadow root (`for`/`id`, `aria-describedby`); each element
  keeps its form controls and their labels together.
- The NooblyJS frame (title "NooblyJS", its logo and favicon) is drawn by `nooblyjs-core` and is not changed here.
  Branding the frame (R1) needs a brand option in `createShell()` or the KombuisCo app shell; it is open in K01's tasks.
