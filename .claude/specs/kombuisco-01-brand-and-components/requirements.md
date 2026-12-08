---
type: Requirements
title: 'KombuisCo K01 — Brand, tokens and the component library: requirements'
description: The requirements for the KombuisCo brand, design tokens, fonts and the shared web components of the UI brief.
tags: [kombuisco, specs, kombuisco-01-brand-and-components]
---

# KombuisCo K01 — Brand, tokens and the component library: requirements

> **Status: built 2026-12-05, waiting for review (R1.1 and R1.3 open).** Roadmap item K01 in `../kombuisco-roadmap.md`. Depends on decisions D2 (prefix, names)
> and D3 (clients). Sources: `../../steering/design/KOMBUISCO-DESIGN-BRIEF.md` §3 to §8 and §12; `../../steering/design/screens/`;
> `../../steering/design/styles/kombuisco-reference.css`; `../../steering/design/brand/`.

Goal: every screen in later phases is built from one token set and one component set, so the KombuisCo look is decided once.

## R1 — Brand in the frame

1. THE frame SHALL show the KombuisCo mark and wordmark (`brand/kombuisco-lockup.svg`) in the top bar, and the mark alone in the side panel header.
2. THE mark SHALL keep the gap at six o'clock, never close the ring, keep gate posts teal, and have no gradients, outlines or shadows (brief §4).
3. EVERY tab title SHALL read `KombuisCo · <screen>`. The favicon set SHALL be `brand/favicon/`.
4. NO emoji SHALL appear in UI or content.

## R2 — Fonts and tokens

1. THE fonts SHALL be bundled with the app: Bricolage Grotesque 700 and 800, Figtree 400, 500, 600 and 700, JetBrains Mono 400 and 500. No CDN.
2. THE tokens SHALL use the `--kr-*` names (brief §5 with the KombuisCo prefix, D2), one set for light and dark.
3. DARK mode SHALL switch on `[data-theme="dark"]`, on `prefers-color-scheme`, or on the VS Code theme.
4. COMPACT density SHALL switch on `[data-density="compact"]` and change only the four values in brief §5.
5. PAGES SHALL never use pure white for the page ground.

## R3 — Components

1. EVERY component in brief §7 SHALL exist as one custom element, with its attributes, slots and states as listed.
2. Status SHALL always be a word plus an icon; colour alone SHALL never carry meaning.
3. ICON-ONLY buttons SHALL have an `aria-label`. One icon set SHALL be used throughout: the stroke set of the reference
   screens (ADR-002).
5. NO element SHALL take an attribute name that HTML or ARIA owns; the brief's `role` on `<kr-human-chip>` is `job` (ADR-002).
4. `<kr-state>` SHALL render empty, loading (skeleton, no spinner) and error (what failed, that work is safe, Try again) as brief §12 writes them.

## R4 — Accessibility and motion

1. THE target standard SHALL be WCAG 2.2 AA, with a 2 px accent focus ring at 2 px offset.
2. TARGETS SHALL be at least 24 px, and 44 px for primary actions.
3. UNDER `prefers-reduced-motion`, the live pulse and skeleton shimmer SHALL stop.

## R5 — Layout

1. COMPONENTS SHALL respond to their container width with container queries.
2. THE side panel SHALL work at 360 to 420 px; the full tab at 1280 px and up; below 860 px the rail SHALL hide.

## R6 — Styleguide

1. `/dev/kombuisco` SHALL show every component in every state of `screens/Components.html`, light and dark, compact and comfortable.
   (Changed 2026-12-05: `/dev/styleguide` stays the NooblyJS kit's page while the hosted apps use that kit, until K17.)
2. THE sample-data strings of the reference set ("Warehouse OS", "EP-042") SHALL NOT appear in the frame outside the seed.
