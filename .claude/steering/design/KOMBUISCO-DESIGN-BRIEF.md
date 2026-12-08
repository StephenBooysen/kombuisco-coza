---
type: Steering
title: 'KombuisCo Software Factory: UI design brief for implementation'
description: 'The UI design brief for building KombuisCo''s screens: the brand, tokens, type, components, the frame and the reference screens to follow.'
tags: [kombuisco, steering, design]
---

# KombuisCo Software Factory: UI design brief for implementation

5 Dec 2026 · Stephen Booysen · for Claude Code

This brief describes every screen of the KombuisCo Software Factory UI so it can be built. It goes with:

| Path | What it is |
|---|---|
| `screens/*.html` | 79 static reference screens. Open `screens/index.html` to browse. Treat them as the visual spec: layout, copy, spacing, states. |
| `styles/kombuisco-reference.css` | The stylesheet every reference screen uses. Rebuild it as design tokens and component styles (§5, §7); don't ship it as is. |
| `brand/` | Logo SVGs (colour, dark, one-colour, lockup) and the full favicon set with its own README. |

The reference screens are design output, not production code. They use inline styles and repeated markup. Build the real thing as web components (§3).

**Static screens and state.** Interactive states are already in the markup as `<div data-state="name">` blocks; inactive states carry `hidden`. For example, `GateProduct.html` holds the review, send-back, approved and sent-back states together.

---

## 1. Product in one paragraph

KombuisCo Software Factory (code name NooblyJS AI) is a self-hosted platform where AI agents, called **teammates**, engineer software from idea to production, and **people approve every handover**. Work flows through four studios, each ending in an approval gate:

1. **Product.** Gate: product package.
2. **Design.** Gate: design package.
3. **Build.** Gate: build package.
4. **Ops.** Gate: go-live.

Alongside the studios sit Security, the Commons (a message board), Teammates and the Factory Console.

**The one principle the UI must make visible everywhere.** Agents go as far as they can on their own. A named person approves before work crosses a team boundary or reaches production. "What needs me?" is always one glance away: the top-bar **Needs you** counter, the For you page, the Approvals inbox, the side panel and the toolbar badge.

## 2. Users and surfaces

| User | Comes to | Main surface |
|---|---|---|
| Product owner, product manager | Prioritise, define epics, approve product package | Chrome extension (full tab) |
| UX designer | Flows, prototypes, design system, accessibility | Chrome extension |
| Solution architect, BA, system designer | Designs, ADRs, contracts, approve design package | Chrome extension |
| Application architect | Technical designs, approve build package | Both |
| Engineer | Tasks, pair with coding teammates, review and merge PRs | VS Code extension |
| Tester | Test plans, cases, runs, defects | Both |
| DevOps / infrastructure | Infra changes, releases, incidents | Both |
| Security lead | Findings, engagements, scope files, risk acceptance | Chrome extension |
| Approver (any role) | Approve or send back packages, go-live | Chrome side panel |
| Admin | Settings, models, budgets, integrations | Chrome extension page |

The factory is an API with two kinds of client. The Chrome extensions (also Edge) are a main extension with the full app plus five studio side-panel extensions: KombuisCo Product, Design, Build, Ops and Security (§9.14). The other client is a VS Code extension. The existing web portal stays during the move and renders the same components.

## 3. Hard constraints

- **No React or any UI framework.** Standard web components, ES modules, CSS custom properties as tokens. Every shared component maps to one custom element (§7). Use Shadow DOM with `::part` and token inheritance, or light DOM with scoped class names. Pick one and be consistent.
- **Three containers, one component set:**
  - **Side panel:** 360 to 420 px.
  - **Full tab:** 1280 px and up.
  - **VS Code webview:** follows the editor theme. Map `--af-bg`, `--af-surface`, `--af-ink` and `--af-border` to `--vscode-*` variables. Accent and status colours stay.
- **Responsive:** components respond to their container width (container queries), not just the viewport.
- **Accessibility:** WCAG 2.2 AA.
  - Full keyboard use, with a visible focus ring (2 px accent outline, 2 px offset).
  - Targets at least 24 px, and 44 px for primary actions.
  - Respect `prefers-reduced-motion`: the live pulse and skeleton shimmer stop.
  - Status is never colour alone; every status is a word plus an icon.
- **Fonts are bundled with the app, never loaded from a CDN.** Bricolage Grotesque (700, 800), Figtree (400, 500, 600, 700), JetBrains Mono (400, 500). The reference screens load Google Fonts only for preview.
- **No dead ends:** every record shows where it came from and where it goes (traceability), and every list has empty, loading and error states.
- **Data:** every record is a markdown file with YAML front matter. Screens show front-matter fields as structured properties and the markdown body as rich text.
- **No emoji** anywhere in UI or content.

## 4. Brand

**Mark.** Eleven persimmon stakes sit on a 12-point circle, and the stake at six o'clock is left out. That gap is the **approval gate**. The two posts beside it are teal, and so is the centre disc, at 85% opacity. Source: `brand/kombuisco-mark.svg`. Construction, in a 48 × 48 viewBox:

```
stakes: rect x=-2.7 y=-5.5 w=5.4 h=11 rx=2.7, transform="rotate(i*30 24 24) translate(24 7.2)", i = 0..11 except 6
gate posts (i=5, i=7): h=12.5, teal
centre: circle cx=24 cy=24 r=7.2, teal, opacity .85
```

**Rules:**
- The gap always faces down.
- Never close the ring.
- Gate posts stay teal.
- Clear space is one stake height.
- No gradients, outlines or shadows.

**Wordmark.** "KombuisCo" in Bricolage Grotesque 800 (letter-spacing −0.03em), with "SOFTWARE FACTORY" beneath in Figtree 600, uppercase, letter-spacing 0.06em, muted colour. The mark sits left of the wordmark, with a gap of 0.38 × the mark size.

**Favicon.** A simplified 8-point grid with 7 stakes, for 16 to 32 px. Files and the `<head>` snippet are in `brand/favicon/README.md`. For the Chrome extension manifest, use `fav-16/32/48.png` and `icon-128.png`. The VS Code activity-bar icon must be one colour; use `kombuisco-mark-mono.svg`.

**Where the brand appears:** the top of the studio rail, the studio menu header, side-panel header, sign-in screen, Chrome toolbar badge, VS Code activity bar, VS Code status bar (16 px, white on persimmon) and tab titles (`KombuisCo · <screen>`). Brand board: `screens/Brand.html`.

## 5. Design tokens

The tokens extend the NooblyJS design system and use the prefix `--af-`. The reference CSS uses the same names without the prefix (`--bg` becomes `--af-bg`). Light and dark themes come from one set. Dark mode is triggered by `[data-theme="dark"]` on the root, by `prefers-color-scheme`, or by the VS Code theme. See `screens/Tokens.html`.

### Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `--af-bg` | #F5F1EE | #1A1412 | Page ground (never pure white) |
| `--af-surface` | #FFFFFF | #241C1A | Cards, panels, inputs |
| `--af-sunken` | #FBF8F6 | #1F1816 | Board columns, search field |
| `--af-chip` | #F5F1EE | #2E2522 | Chips, placeholders |
| `--af-hover` | #F0E9E4 | #2E2522 | Hover fills, meter tracks |
| `--af-border` | #E6DED8 | #3A2F2B | Card borders |
| `--af-border-strong` | #DCD2CB | #4A3D38 | Inputs, secondary buttons, dashed dividers |
| `--af-divider` | #F0E9E4 | #312824 | Table rows |
| `--af-ink` | #241C1A | #F5EDE8 | Primary text; active nav fill |
| `--af-ink-2` | #4A3F3A | #D6C9C2 | Body text in cards |
| `--af-muted` | #6B605A | #A89A92 | Labels, captions (5.6:1, do not lighten) |
| `--af-on-ink` | #FFF8F2 | #241C1A | Text on ink fill |
| `--af-accent` | #C2471F | #C2471F | Primary action, "Needs you", meters, focus. Use sparingly. |
| `--af-accent-hover` | #A63F1C | #D4572D | Primary hover |
| `--af-accent-link` | #A63F1C | #F2A27E | Links |
| `--af-accent-soft` / `-text` | #FCE3D6 / #8A3415 | #3D2219 / #FFC7AE | Soft accent |
| `--af-accent-tint` | #FFF4EE | #2C1D17 | Selected rows, current flow step |
| `--af-teal` | #2B7F86 | #4FA7AE | Working, passed, done |
| `--af-teal-soft` / `-text` | #DDEFEC / #1C5A5F | #173A3D / #9ED9D3 | Done, Approved, Passed pills |
| `--af-warning` | #B7791F | #E0A84A | Warning icons |
| `--af-warning-soft` / `-text` | #FBEFD2 / #6E4A0E | #3A2C12 / #F5D48E | Waiting pills |
| `--af-danger` | #B42B3A | #E0707C | Errors, blocked, destructive |
| `--af-danger-soft` / `-text` | #F8DADD / #7D1A26 | #3D1A1F / #F5B3BA | Blocked, Failed pills |
| `--af-info-soft` / `-text` | #E3EAF5 / #22406E | #1C2A40 / #B9CDF0 | In progress pills (new token) |
| `--af-neutral-soft` / `-text` | #ECE6E1 / #5E534D | #2E2522 / #CDBFB7 | Draft, Not started, counts |
| `--af-term` | #241C1A | #140F0E | Terminal and log panels |
| `--af-tier-opus` / `-sonnet` / `-haiku` | #241C1A / #C2471F / #F2A27E | #F5EDE8 / #E0663C / #8A4A30 | Model badges; differ in lightness |

Teammate avatar grounds come from NooblyJS: `av-peach`, `mint`, `lilac`, `butter`, `sky`, `sage`, `rose` and `sand`, each with a `-deep` partner, plus `av-face` #FFF8F2.

### Type

| Token | Spec | Use |
|---|---|---|
| `--af-type-page` | Bricolage 800, 44/1.05, −0.03em (34 px in side panel) | H1, one per page |
| `--af-type-page-2` | Bricolage 800, 34/1.1, −0.02em | Gate titles |
| `--af-type-section` | Bricolage 800, 32/1.1 | Large section titles, empty states |
| `--af-type-card` | Bricolage 700, 22/1.2, −0.01em | Card titles (`.st`) |
| `--af-type-card-sm` | Bricolage 700, 18/1.25 | Small card titles (`.st2`) |
| `--af-type-stat` | Bricolage 800, 38/1, tabular | Stat tiles |
| `--af-type-lead` | Figtree 400, 17/1.55, muted | Page subtitle |
| `--af-type-body` | Figtree 400, 16/1.55 | Default |
| `--af-type-table` | Figtree 400, 15, tabular | Table cells |
| `--af-type-label` | Figtree 600, 14.5 | Buttons, nav, form labels |
| `--af-type-caption` | Figtree 600, 12.5, muted | Meta labels, pills |
| `--af-type-eyebrow` | Figtree 700, 12.5, 0.06em, uppercase | Overlines, sparingly |
| `--af-type-mono` | JetBrains Mono 400, 13 | IDs, costs in logs, code |

Money and counts always use tabular figures.

### Space, shape, depth, density

- **Space:** 4, 8, 12, 16, 20, 24, 32, 40, 48.
- **Page layout:** 32 px between page sections and 20 px between cards. The main column is up to 1320 px, padded 32 px top and 40 px at the sides (16 px below 860 px).
- **Radius:**
  - Chip: 8.
  - Button and input: 12.
  - Tile: 18.
  - Card: 20.
  - Hero and modal: 24.
  - Pill, avatar and meter: 999.
- **Depth:** borders separate things. Shadows only for hover lift (`0 10px 24px -14px rgba(60,30,20,.35)`) and floating layers (`0 24px 48px -20px rgba(60,30,20,.40)`).
- **Density:** comfortable by default. Compact mode for engineers and lists of 50+ rows, set by `[data-density="compact"]` on the root:

| Token | Comfortable | Compact |
|---|---|---|
| `--af-pad-card` | 24px | 16px |
| `--af-row-y` | 14px | 7px |
| `--af-gap` | 20px | 12px |
| Body text | 16px | 15px |

## 6. App shell

### Full tab (≥ 1280 px): two-level navigation

Three columns: `72px | 236px | 1fr`. Both nav columns are sticky, full height, and scroll on their own.

**1. Studio rail** (72 px, far left, always dark: `#2A201E`, and `#120E0D` in dark theme)
- **Top:** the KombuisCo mark (links to For you).
- **Studio items:** a 20 px icon over an 11 px label, each 60 × 52 px with 12 px radius:
  1. Home
  2. Product
  3. Design
  4. Build
  5. Ops
  6. Security
  7. *(divider)*
  8. Commons
  9. Teammates
  10. Console (admins only)
- **Colours:** labels are `#CDBFB7`; hover adds an 8% light fill; the current studio has a 14% light fill and white text.
- **Badges:** a persimmon count badge sits top-right of a studio when something there needs you. The reference uses Home 6, Build 4, Ops 1 and Security 2.
- Each item links to the first screen of its studio.

**2. Studio menu** (236 px, surface background, right border)
- **Header:** "KombuisCo" (Bricolage 800, 22 px) with an outlined chip naming the current studio ("Product Studio").
- **Product switcher:** a full-width button, "Product · Warehouse OS ▾".
- **Menu items** for the current studio: 17 px icon and label, 40 px tall, 12 px radius. The current item has an ink fill with on-ink text. Counts sit at the right as accent pills. Items per studio:
  - **Home:** For you, Approvals inbox, Activity, Metrics
  - **Product:** Strategy, Feedback, Ideas, Prioritisation, Roadmap, Releases, Epics and specs, UX
  - **Design:** Design work items, Business requirements, Solution architecture, System design, Contracts, Decisions (ADRs), Quality and threats
  - **Build:** Technical designs, The line, Tasks, Pull requests, Testing, Defects
  - **Ops:** Platform, Releases and go-live, Operations, Incidents, Feedback
  - **Security:** Overview, Findings, Engagements, Threat models, Scope files
  - **Commons:** Channels, Daily digest, Mentions
  - **Teammates:** Roster, Hire a teammate, Improvement proposals
  - **Console:** Settings, Sync conflicts, Audit log
- **Bottom:**
  - the **budget card**: an "Accepting work" status pill, a cost meter ("Factory spend today $0.29 of $20") and the **Stop all runs** kill switch;
  - the user row: avatar, name, role, and a sign-out icon button.

**3. Content** (max 1320 px, padding 32 px top, 40 px sides)
- **Utility row** first, right-aligned, with no full-width bar:
  - global search, max 420 px: "Search records, people, teammates", with a `Ctrl K` hint;
  - the **Needs you** button: accent outline, hand icon, count; it links to the Approvals inbox;
  - notifications bell with an unread dot.
- **Delivery-flow breadcrumb** (`<af-flow-breadcrumb>`) on every work item: Product › [gate] › Design › [gate] › Build › [gate] › Ops › [go-live gate] › Production. Each stage shows one of three states:
  - Done: teal-soft fill with a check.
  - Current stage: accent outline, "· in progress".
  - At a gate: accent outline, gate icon and the gate name.

  Passed gates show a teal gate icon.

**Below 860 px:** the studio menu hides, leaving the 64 px studio rail, and the search field hides; keep a search icon.

### Side panel (360 to 420 px)

The header is 44 px: mark and "KombuisCo", then icon buttons for search-and-jump, Needs you (count), open full tab and the user avatar. Content is a single column with 14 px padding. In the reference set, the side panel is shown through its four main screens.

### VS Code

There's a Factory activity-bar container with tree views, a status bar item and webview panels using the same components (§9.11).

## 7. Shared components (custom elements)

Design these once; every screen is built from them. Names are suggestions, prefix `af-`. Attribute lists are a starting point. See `screens/Components.html`.

| Element | What it shows | Key attributes and slots | States |
|---|---|---|---|
| `<af-status-pill>` | Word + icon in a soft fill | `status` (waiting, needs-you, blocked, in-progress, done, approved, draft, sent-back, over-target, passed, failed, not-started, accepted, proposed, merged, live), `label` override | Each status has a fixed icon and colour: needs-you is solid accent with white text; done, approved and passed are teal-soft; waiting is warning-soft; blocked, failed and sent-back are danger-soft; in-progress is info-soft; draft and not-started are neutral or outline |
| `<af-severity-badge>` | Critical / High / Medium / Low as a word, plus 1 to 4 bars | `level` | — |
| `<af-model-badge>` | Tier swatch + model name | `model` = opus, sonnet, haiku | — |
| `<af-teammate-chip>` | Illustrated avatar, name, job title, model badge, state | `teammate-id`, `size`, `state` = working (live pulse), waiting (hourglass), idle (clock), `show-model`, slot `sub` | working, waiting, idle |
| `<af-human-chip>` | Initials or photo avatar (never illustrated), name, role, optional mark ("Owner", "Approver", "Approved", "Waiting") | `person-id`, `size`, `role`, `mark` | — |
| `<af-avatar-stack>` | Overlapping avatars (people and teammates) | `ids` | — |
| `<af-vote>` | Human avatar with a small vote badge (teal check = approved, amber hourglass = waiting) | `person-id`, `vote` | approved, waiting |
| `<af-record-card>` | Type icon, ID, type, status pill, optional Needs you marker, title link, meta line, then a dashed divider and owner, approvers, teammates and cost; optional action row | `record-id`, `needs-you`, slot `actions` | default, needs-you (accent border), selected, hover lift |
| `<af-run-card>` | Run ID, status or Needs you, task title, optional last tool call line (mono), 9-segment station bar, teammate avatar, model badge, cost so far | `run-id` | queued, in-progress, needs-you |
| `<af-run-stepper>` | Stations in a horizontal stepper with model and cost under each | `run-id` | done (teal), current (accent spinner), failed (danger), skipped (dashed), todo |
| `<af-flow-breadcrumb>` | Delivery flow, §6 | `stage`, `at-gate`, `compact` (side panel: gate label hidden) | — |
| `<af-approval-gate>` | Title, route, status, checks summary, checklist, approvers with votes, cost meter, Approve / Send back, Delegate | `gate-id`, `variant` = full or compact | review, send-back (reason form), approved (handover), sent-back, blocked (Approve disabled with reason) |
| `<af-readiness-checks>` | List of pass/fail checks with reason and "Must pass" chip | — | pass, fail |
| `<af-evidence-pack>` | Summary, stat tiles (stories, tests, coverage, cost), screenshots, risks | `package-id` | — |
| `<af-trace-chain>` | Linked chain of records, each with ID, label and status | `record-id` | done (teal), current (accent outline), todo (dashed) |
| `<af-commons-post>` | Author chip (teammate shows model and owner; person shows role), type pill with icon, time, body, linked record chip, reply count, AI reply budget | `post-id`, `type` = working-on, question, advice, proposal, decision, blocker, handover | Each type has its own icon and colour |
| `<af-cost-meter>` | Label, "$x of $y", bar | `spent`, `budget`, `label` | Normal; over budget turns danger |
| `<af-sync-badge>` | Sync icon, external key (Jira, Bitbucket, Target Process), "synced Xm ago" | `key`, `synced-at`, `conflict` | synced, conflict (danger-soft) |
| `<af-diff-viewer>` | Code diff, infrastructure plan or document change; header with file name and an Inline / Side-by-side toggle | `mode` | added (teal tint), removed (danger tint), changed (amber tint) |
| `<af-properties>` | Front-matter fields as label/value rows | — | read, edit (form) |
| `<af-markdown-editor>` | Rich-text body editor with a properties form and revision label; stale-save banner "Someone changed this; review their changes" with Compare / Take theirs and reapply mine | `record-id`, `revision` | clean, dirty, stale |
| `<af-list-toolbar>` | Filter pills with counts, search, saved views select, view toggle (List / Board / Timeline / Graph / Cards) | — | — |
| `<af-data-table>` | Tables at row padding `--af-row-y`, tabular figures, hover and selected tint | — | comfortable, compact |
| `<af-kanban>` | Columns on a sunken background with name and count; empty columns fold to a 42 px vertical strip on The line | — | — |
| `<af-state>` | Empty / loading / error | `kind` | Empty: icon circle, title, says what appears here and who fills it. Loading: skeleton, no spinner. Error: says what failed, reassures, Try again. |
| `<af-budget-card>` | Accepting work status, factory spend meter, Stop all runs | — | accepting, paused |
| `<af-kill-switch>` | Danger button with confirm | `scope` | — |

**Icons.** The reference screens use a small inline stroke icon set: 24 viewBox, 1.8 stroke, round caps, `currentColor`. NooblyJS specifies Bootstrap Icons 1.11, so either is acceptable; pick one and use it consistently. Icon-only buttons need an `aria-label`.

## 8. Content rules

- **Teammates are colleagues.** Write "Ada is drafting the Risks section", not "Agent 4 running". Teammates have illustrated avatars; people have initials or photos. Never mix the two styles.
- **Status is a word plus an icon:** "Waiting for approval", "Blocked", "Done". Never colour alone.
- **Cost is visible.** Run cards, teammate cards and packages show model and cost so far. Budgets read "$0.29 of $20".
- **Join related facts with a middle dot:** "Product → Design · 7 of 7 checks pass · waited 2 days, target 1 day".
- **Blocked actions say why and what unblocks them:** "Can't approve until ADR-020 is accepted". Errors say how to fix them.
- **Send back always needs a reason**, which is posted to the record's Commons thread.
- **Only people merge.** The Merge button doesn't exist for teammates.

---

## 9. Screens

Each entry gives the reference file, its purpose, what it shows, the main actions, and states or behaviour. All list screens get an `<af-list-toolbar>` (filters, saved views, view toggle) and empty, loading and error states. Sample data uses the product Warehouse OS and epic EP-042 Wave picking throughout. Keep the copy unless real data replaces it.

### 9.0 Start here

**Key flows**: `Flows.html`. An index of the nine flows (§10), each a row of numbered links to its screens. It's a design artefact, not a product screen.

### 9.1 Foundations

- **Brand**: `Brand.html`. Logo story, lockups, sizes, favicon, construction, rules.
- **Design tokens**: `Tokens.html`. Colour light and dark, type, status, severity, models, density.
- **Shared components**: `Components.html`. Every component in §7 with states, labelled with its custom-element name.

### 9.2 Home

**For you**: `ForYou.html`
- **Purpose:** personal start page.
- **Header:** "For you" with a lead stating how many things need you and the oldest wait.
- **Needs you section** (hand icon and count): record cards with inline actions.
  - Product package for EP-042 (Approve / Send back / Open gate).
  - Design package for EP-038, blocked: Approve is disabled with "Can't approve until ADR-020 is accepted".
  - PR-218 review (Review PR / Live preview).
  - A Commons Question from Bo addressed to you (Reply / Hand to Priya).
- **Below:** My work in progress (table: ID, title, status, teammates, cost).
- **Teammates working for you:** chip with state, current task and a today budget meter, plus the total "$3.12 of $21 today".
- **Recent Commons replies.**

**Approvals inbox**: `Approvals.html`
- **Purpose:** everything waiting for me across studios, oldest first.
- **Toolbar:**
  - Studio filter pills with counts.
  - Saved view ("Mine, oldest first", "Over target", "Gates only").
  - List / Board toggle.
  - "Delegate while away".
- **Table columns:**
  - Waiting: age, plus target status such as "Over target by 1 day" in danger or "Due in 2 hours" in warning.
  - Gate: name and route.
  - Item: with readiness summary and icon.
  - Blocked behind it.
  - Approvers: each a vote avatar.
  - Cost.
  - Actions: Approve / Send back / More (delegate). Approve is disabled with a tooltip when blocked.
- **Right column** (380 px, sticky): a preview of the selected row as a compact `<af-approval-gate>` with "Open full gate".

**Activity**: `H-Activity.html`
- **Purpose:** feed of what people and teammates did.
- **Filters:** Everything / People / Teammates, plus product, studio and who.
- **Feed:** grouped by day; each item has an avatar, sentence, linked record chip, time and an Open button.
- **Side:** Filters panel and a Following list (Follow adds a record to For you).

**Metrics**: `H-Metrics.html`
- **Period:** 7 days / 30 days / Quarter toggle.
- **DORA's five tiles:** deployment frequency, lead time for changes, change failure rate, failed deployment recovery time, rework rate.
- **Approval turnaround by gate:** bars with target.
- **Cost by studio** (bars) and SLO attainment (service, objective, attained, error budget left, status: On track / At risk / Burning fast).
- **Cost per product, and rework by studio.**
- **Drill-down:** select any number to see the runs behind it.

### 9.3 Product Studio (Aha! and Productboard patterns)

**Strategy**: `P-Strategy.html`
- **Vision:** large statement on an ink card.
- **Goals:** a card per goal with key results as progress meters, epics rolling up as chips, and "Link epics".
- **Initiatives table:** goal, epics, story progress, owner.
- **Actions:** Edit strategy.

**Feedback inbox**: `P-Feedback.html`
- **Table:** ID, source (icon + Portal / Email / Teams / Slack / Support / Sales), customer and excerpt, importance (Critical customer / Important / Nice to have), status (New / Triaged / Linked), linked to (idea or feature, or a Link button).
- **Right:** detail of the selected item with the highlighted text (accent-soft mark), a "Link highlight to" select, customer importance, Link highlight / Mark triaged.
- **Filters:** Untriaged / All / Critical customers.

**Ideas**: `P-Ideas.html`
- **Table:** votes, RICE score, status (Promoted / Under review / Possible duplicate / Planned) and next step (Score, Promote, "Merge into ID-090", or link to the epic).
- **Duplicate notice:** an info note says a teammate flagged a likely duplicate.
- **Actions:** scorecard selector and New idea.

**Prioritisation board**: `P-Prioritise.html`
- **Table:** features ranked by scorecard; drivers as columns (goal fit and impact as 5-dot scales, reach, effort, confidence, score).
- **Right panel:** "Why EP-042 ranks first", with the formula and driver checks.
- **Actions:** Compare two, Edit drivers. Drag to override a rank asks why.

**Roadmap**: `P-Roadmap.html`
- **Views:** Now / Next / Later (default), Timeline, Strategy.
- **Swimlanes:** by initiative, as a grid with lane name plus three columns of mini record cards; empty cells read "Drop an epic or idea here".
- **Actions:** Share read-only link, swimlane selector, drag to re-plan.

**Releases**: `P-Releases.html`
- **Release cards:** ID, status, dates, title, capacity meter ("21 of 34 points"; over capacity turns danger and says "over by 7") and contents list with points.
- **Actions:** Move scope, Plan, New release. Views: Cards / Timeline.

**Epic page (PRD)**: `Epic.html`. The **record page** pattern.
- **Header:**
  - Breadcrumb and delivery flow (at the product package gate).
  - Chips: Epic, ID, status, sync badge.
  - Title and one-line summary.
  - Actions: Edit with teammates, Run readiness check, Open approval gate (primary).
- **Live banner:** info-soft "Ada is drafting the Risks section…" with a live pulse.
- **Tabs:** PRD / Stories (8) / Activity / Commons (12) / Links (6).
- **Body:**
  - Revision line and Edit.
  - Problem, Goals, Non-goals.
  - Stories table plus one story's Given/When/Then.
  - UX thumbnails (flow and prototype).
  - Risks as a skeleton while the teammate writes.
- **Traceability chain:** feedback → idea → this epic → design package → technical designs → release.
- **Right column:**
  - Properties: status, owner, approvers with marks, goal, initiative, release, score, teammates with state, cost meter, sync.
  - Definition of ready: 6 checks, "6 of 6".

**UX: Flows**: `P-UXFlows.html`
- **Navigation:** tabs Flows / Prototypes / Design system / Accessibility and research, plus an epic selector and flow switcher.
- **Diagram:** built from placed boxes: person start, steps, decision gateway, outcomes. Comment pins as accent chips.
- **Right:** linked stories and who's on it.

**UX: Prototypes**: `P-UXPrototypes.html`
- **Controls:** screen switcher and device toggle (Phone / Tablet / Desktop).
- **Preview:** live preview frame (the floor screen) with numbered comment pins.
- **Right:** numbered comments by person or teammate, and linked stories.
- **Actions:** Open in a tab, Comment on a spot.

**UX: Design system**: `P-UXDesignSystem.html`
- **Tiles:** tokens, components, open proposals.
- **Components table:** element, purpose, used in, status.
- **Change proposals table:** ID, proposal, from, status.
- **Actions:** Propose a change.

**UX: Accessibility and research**: `P-UXAccessibility.html`
- **WCAG 2.2 AA review table:** criterion, name, Pass/Fail, notes, Resolve.
- **Usability findings:** cards with severity, how many participants, Record fix / Link to story.

**Product package gate**: `GateProduct.html` (see §9.8).

### 9.4 Design Studio: Architecture and Design

All screens of a design work item share the breadcrumb, delivery flow (Design · in progress), header chips (Design work item, DW-042, status, sync) and a tab bar: Overview / Business requirements / Solution architecture / System design / Contracts / Decisions / Quality and threats / Gate.

**Design work item (Overview)**: `D-WorkItem.html`
- **Intake checklist:** pass, in progress and not started items.
- **Open questions:** Commons Question with "Router added Priya Naidoo · 2 of 6 AI replies used", plus Reply / Ask Product.
- **Early-look advice** already given.
- **Right:** properties (owner, approvers, link to the approved product package, systems, teammates, cost) and traceability.
- **Actions:** Ask Product, Start design.

**Business requirements**: `D-BusinessReq.html`
- **Process:** BPMN as a diagram (start, event, tasks, gateway, hold and release, end).
- **Business rules table:** ID, rule, priority, linked story.
- **Glossary.**
- **Actions:** Edit, Trace to stories.

**Solution architecture**: `D-SolutionArch.html`
- **Left:** arc42 section nav (1 to 12).
- **Main:** C4 context diagram rendered from text (people, system, external systems) with View source / Container view links.
- **Options analysis table:** fit, cost, risk, verdict (Chosen / Rejected).

**System design**: `D-SystemDesign.html`
- **System switcher:** wave-service / inventory-api / picker-app.
- **Content:** component tiles, data model table (field, type, notes), runtime sequence as a numbered list (from → to, call).

**Integrations and contracts**: `D-Contracts.html`
- **Spec switcher:** OpenAPI / AsyncAPI.
- **Endpoints table:** method, path, change (Added / Changed / Removed · breaking) and summary.
- **Diff viewer** of the schema.
- **Right:** consumers with acknowledgement status, and a warning note for the breaking change.
- **Actions:** Notify consumers.

**Decisions (ADRs)**: `D-ADRs.html`
- **Decision log table:** ID, decision, status (Accepted / Proposed / Superseded by ADR-x), owner, updated.
- **Right:** the selected ADR in MADR form (Context, Options, Decision, Consequences) with Accept / Supersede / Comment.
- **Actions:** Propose a decision.

**Quality and threats**: `D-TechReqs.html`
- **Quality scenarios table:** attribute, scenario, measure, verified by.
- **STRIDE grid:** one tile per category with threat, mitigation and whether it's linked to a task.
- **Actions:** Link mitigation.

**Design package gate**: `GateDesign.html` (see §9.8).

### 9.5 Build Studio

**Technical designs**: `B-TechDesigns.html`
- **Table:** one per epic per system: ID, system and epic, status (Draft / Accepted), teammates, Accept (application architect only).
- **Right:** template sections of the selected design, with checks and Accept / Comment.

**The line**: `Main.html` (keeps the existing design)
- **Board:** a column per station: Queued, Triage, Spec, Approve, Build, Verify, Review, Security, Repair.
- **Folding:** empty stations fold to a 42 px dashed vertical strip with a count and rotated label.
- **Run cards:** `<af-run-card>` with model, cost so far and a Needs you marker.
- **Finished today table:** run, task, outcome, model, cost.
- **Actions:** open run (card), Stop a run, New task. Stop all is in the budget card at the bottom of the studio menu.

**Run detail**: `RunDetail.html` (keep)
- **Header:** breadcrumb and delivery flow; title is the task; chips for run ID, status, story, task and budget.
- **Actions:** Retry from (station select) + Retry, Stop run.
- **Stepper:** `<af-run-stepper>` with model and cost per station.
- **Content:** agents on this run with the stations they own, live output (terminal), checks and artifacts (download).
- **States:** an approve-spec action appears when the run waits at Approve.

**Tasks**: `B-Tasks.html`
- **Table:** ID, task, assignee (teammate or person), status, depends on, action (Take over / Hand to a teammate).
- **Right:** definition of done for the selected task, ending in "Merged by a person · teammates never merge".
- **Dependency graph** as placed nodes. Views: List / Graph / Board.
- **Actions:** Assign to teammate, Take over, Hand back.

**Pull requests**: `B-PullRequests.html`
- **Table:** PRs waiting for review: AI review, security (pill or severity badge), gates "4 of 5", live preview link.

**Pull request, ready to merge**: `B-PR.html`
- **Header:** delivery flow; chips for ID, status, sync, "Opened by Bo"; actions Live preview and Request changes.
- **Evidence pack:** summary, tiles and traceability chain.
- **Reviews and gates:** AI review, security review, gates.
- **Changes:** diff viewer.
- **Right:** Merge card (reviewer chip, "Merge into main", "Only people can merge. Teammates never see this button.") and properties.

**Pull request, blocked by a Critical finding**: `B-PRBlocked.html`
- **Alert:** "A Critical finding blocks this merge and the build package", with a link to the gate.
- **Security review row:** fails with a Critical badge.
- **Merge:** disabled, with the reason, using `aria-describedby`.

**Testing**: `B-Testing.html`
- **Header:** test lead teammate chip.
- **Tiles:** criteria covered, last run, quarantined, test cost.
- **Acceptance-criteria coverage matrix:** criteria × Unit / Integration / E2E / Manual, covered or not, as icon plus screen-reader text.
- **Runs by level.**
- **Flaky tests waiting for a tester's decision:** Approve quarantine / Keep in suite.
- **Actions:** Open test plan, File defect.

**Defects**: `B-Defects.html`
- **Table:** ID, defect and source (e.g. "from INC-14 · production"), story, severity suggested by a teammate, severity set by the test lead (or Set severity), fix by (or Assign fix), status.
- **Note:** explains a defect that came from an incident through the feedback router.

**Build package gate**: `GateBuild.html` (see §9.8).

### 9.6 Ops Studio

**Platform**: `O-Platform.html`
- **Environment catalogue:** Preview, Test, Staging (Drift detected), Production, each with version and note.
- **Infrastructure changes table:** plan, policy, cost and status.
- **Plan viewer:** for the selected change (`<af-diff-viewer>` with a terraform plan) with Approve change.
- **Drift card:** Adopt into code / Revert.
- **Golden-path templates.**

**Releases and go-live**: `O-Releases.html`
- **Header:** delivery flow at the go-live gate; actions Go-live gate and **Stop rollout**.
- **Rollout:** 3 steps (canary 5% done, 25% in progress, all of the DC not started), health tiles with rollback thresholds (error rate, p95, waves released) and the release teammate watching.
- **Rolled-back state** (danger card): "Rolled back to 2.2.4 at step 2", with why, the time to roll back and the orders affected, plus Open incident.
- **Interactive:** the reference has a "Simulate a health drop" control to show the rollback state; remove it in production.
- **Release plans table** below.

**Operations**: `O-Operations.html`
- **Period toggle.**
- **SLOs and error budgets table:** budget meter per service.
- **Alerts:** severity, alert, linked runbook, Acknowledge.
- **Cost by environment.**

**Incident**: `O-Incidents.html` (live incident page)
- **Header:** ID, "SEV2 · live 14 min", restricted marker; actions Post update and Close incident.
- **Timeline.**
- **Suggested runbook:** steps with Approve step buttons. A teammate runs a step only after a person approves; the next step stays disabled until it's relevant. The approved state turns the step into Done.
- **Likely causes:** ranked by confidence meter, with the source of the ranking.
- **Internal updates:** posts and a composer.
- **Right:** properties (commander as a person, severity, services, start, teammates, release link) and an "Afterwards" note: closing it opens a defect and a post-incident review.

**Production feedback**: `O-Feedback.html`
- **Table:** signals: what and evidence, routed to (Build / Platform / Product), work item link, fix status.
- **Actions:** Merge duplicates.
- **Note:** a person confirms routes going to Product.

**Go-live gate**: `GateGoLive.html` (see §9.8).

### 9.7 Security

Open findings and incidents are restricted. Show a neutral lock banner that explains why this person can see them.

**Overview**: `S-Overview.html`
- **Severity tiles.**
- **Blocked by Critical findings:** links to the PR and gate.
- **Engagements running:** live pulse.
- **Open findings by product.**
- **Actions:** Start engagement.

**Findings**: `S-Findings.html`
- **List:** ID, finding, severity, status (Triaged / Accepted risk / Fixed / Rejected), retest.
- **Detail** of the selected finding: found by, proof of exploit (terminal block), reproduction steps, suggested fix.
- **Accept the risk** (High only, approver of the affected package): expiry date and reason are both required before Accept risk enables. On accept, show an accepted note and Undo. Request retest is always available.

**Engagements**: `S-Engagements.html`
- **List:** white, gray and black box modes, target, scope file link, status.
- **Live log.**
- **Right:** a danger-bordered **Kill switch** card ("Halt EN-07") and properties (mode, target, started by the Security Lead, teammate, budget).

**Threat models**: `S-ThreatModels.html`
- **Tiles:** threats found, gaps against design, last built.
- **Table:** area, source (code / running system / design), finding, status.
- **Gap callout** (danger note).
- **Actions:** Rebuild from code.

**Scope files**: `S-ScopeFiles.html`
- **Table:** targets in and out of scope.
- **Approvals:** two needed (Security Lead and product approver) with votes; Approve scope / Send back.

### 9.8 The four approval gates: one pattern

Files: `GateProduct.html`, `GateDesign.html`, `GateBuild.html` and `GateGoLive.html`. Compact versions: the Approvals preview, `SidePanelGate.html` and the VS Code webview. One component, `<af-approval-gate>`, serves them all.

**Header:**
- Breadcrumb and delivery flow (at this gate).
- Chips: gate name, route ("Product Studio → Design Studio"), status.
- Title: "Approve the {package} for {ID} {name}".
- "Requested by {owner} · {when} · target {target}".

**Main column:**
1. **What's inside:** checklist of artifacts with links, each with a status pill.
2. **Readiness checks:** pass or fail with a reason, a "Must pass" chip, and a summary pill "6 of 7 pass".
3. **Evidence:** `<af-evidence-pack>`.

Per-gate extras sit above these:
- **Design gate:** Architecture Reviewer teammate findings with severity and resolution.
- **Build gate:** an alert card for the open Critical finding, with retest status.
- **Go-live gate:** a rollout plan (steps and automatic rollback rule).

**Decision panel** (right, sticky):
- Approvers with vote, time and "Your vote".
- Cost meter.
- **Approve** (primary, full width; label names the handover, e.g. "Approve and hand to Design").
- **Send back.**
- Delegate to someone else.
- Under it: "What happens after approval", naming the next studio's teammates who will start.

**Behaviour:**
- **Must-pass failing:** Approve is disabled and a danger-soft box beneath says exactly why and what unblocks it. Examples: Design ("ADR-020 is still proposed…"); Build ("Blocked while SEC-118 (Critical) is open…").
- **Send back** swaps the buttons for a required reason textarea ("Why are you sending it back?", at least a sentence). The submit button is disabled until it's filled. The reason posts to the record's Commons thread.
- **Approved:** a teal handover card at the top, "Approved. Handed to {studio}", with the next teammates showing "started · just now" and Undo for 30 seconds. The "What happens next" card disappears.
- **Sent back:** a danger card "Sent back to {studio}" with Undo; the owner and drafting teammates are notified.

| Gate | Example | Route | Reference state |
|---|---|---|---|
| Product package | EP-042 Wave picking | Product → Design | All checks pass; 1 of 2 approved |
| Design package | EP-038 Cycle counting | Design → Build | Blocked: ADR-020 proposed |
| Build package | EP-031 Pick-path optimiser, 2.4.0-rc.3 | Build → Ops | Blocked: SEC-118 Critical open |
| Go-live | Warehouse OS 2.3.0 | Ops → Production | All pass; 2 of 3 approved; rollout plan |

In-team checks use the same pattern, reduced: technical design acceptance, every merge, test report acceptance and risk acceptance.

### 9.9 Commons

`Commons.html`. A message board, not a chat. Three columns:

- **Channels:** grouped as Workspace, Systems, Work items, Topics, Restricted (lock icon), Direct, with unread counts.
- **Thread:**
  - Channel title and member count.
  - Posts as `<af-commons-post>`, with replies indented.
  - AI-only threads show a reply budget ("3 of 6 replies used").
  - Router notes appear as an info note ("Router: this needs a product decision. Added Priya Naidoo…").
- **Daily digest:** written by the Commons teammate.

The composer has a post-type selector (Working on, Question, Advice, Proposal, Decision, Blocker, Handover), a textarea, Link a record and Post. Teammate posts show model and owner; person posts are visually equal.

### 9.10 Teammates

**Roster**: `T-Roster.html`
- **Cards:** 56 px avatar, name, job title and studio, model badge, lifecycle stage (Draft / Onboarding / Evaluation / Active / Paused / Retired), state, today's budget meter, owner.
- **Dashed "Hire a teammate" card.**
- **Filters:** All / Working / Paused / In evaluation. Views: Cards / List.

**Teammate profile**: `T-Profile.html`
- **Hero:** 124 px avatar, name, role · studio · owner, model, stage, current work; actions Pause, Change model, Edit skills.
- **Main:** skills (from the Skill Library), knowledge packs, memory notes (Personal or Team, editable, reviewed by the owner) and recent work.
- **Right:** model and escalation, budget today and month, owner, timesheet, evaluation scores.

**Hire flow**: `T-Hire.html`. A 5-step stepper (left nav), step content (centre) and a live preview card (right):
1. **Role template** (option cards).
2. **Name and face** (avatar picker).
3. **Model and skills.**
4. **Owner and budget**, with validation copy ("Rate must be a number above 0…").
5. **Evaluate and activate:** graded results, pass bar, Activate. The active state shows "Kit is active…".

**Improvement proposals**: `T-Improvements.html`
- **Cards:** teammate chip, proposal title, diff of the skill file, evidence from graded runs, before and after score bars.
- **Actions:** Approve (owner) / Reject.

### 9.11 Factory Console (admins)

Tabs: Settings / Sync conflicts (count) / Audit log.

**Settings**: `C-Settings.html`
- **Edition and sign-in:** edition, provider, tenant, allowed domains.
- **Access and roles table.**
- **Model routes and budgets:** role → default model, escalation, daily cap, plus a monthly meter.
- **Quality-gate defaults:** checks with a Must pass checkbox.
- **Integrations:** Jira, Bitbucket, Target Process with health, last sync and conflicts.
- **Kill switch** (danger card): "Stop everything".

**Sync conflict**: `C-Conflicts.html`
- **Header:** record, conflict sync badge, owner.
- **Explanation note.**
- **Versions side by side:** the external version, the factory version, and the merge teammate's proposal with confidence. Highlighted differences.
- **Actions:** Use Jira version, Use factory version, Use proposal (primary), Edit before saving.

**Audit log**: `C-Audit.html`
- **Table:** when, who (person or teammate), what, record.
- **Filters and Export CSV.**

### 9.12 Chrome extension

**Sign-in**: `X-SignIn.html` (400 px)
- **Content:** large mark, "KombuisCo / SOFTWARE FACTORY", tagline "Your teammates build. You approve every handover.", and the organisation chip once known.
- **One button:** "Sign in with Microsoft" (corporate edition) or "Sign in with Google" (community edition).

**Side panel: For you and context card**: `SidePanelForYou.html`
- **Context card:** when the open tab is a Jira issue, Bitbucket PR or Target Process card, it shows the linked record (ID, status, title), compact delivery flow, approvers' votes, teammates with live state, cost, the latest Commons post and a quick-post input. If nothing is linked, offer "Link to a factory record".
- **Needs you:** compact items with Review and approve / Send back; blocked items show why.
- **Jump to:** search plus recent chips.

**Side panel: Approvals inbox**: `SP-Approvals.html`. A compact list with filter chips (All / Gates / Merges / Risk); each item shows target status and inline actions.

**Side panel: approve a package**: `SidePanelGate.html`. The compact `<af-approval-gate>`: a collapsible readiness summary ("7 of 7 readiness checks pass"), contents, votes, cost, Approve / Send back with required reason, approved handover state, and "Open full gate in a tab".

**Notifications and toolbar badge**: `X-Notifications.html`
- **Toolbar icon:** carries a badge with the number of items needing me.
- **Five notification types,** each with an icon, title, one line and one action:
  - Approval waiting.
  - Blocker raised.
  - Reply to me.
  - Go-live approved.
  - Incident opened.

The full tab is the extension page running the full app shell (§6).

### 9.13 VS Code extension

The reference frames are generic editor layouts in a dark theme, to show placement only. Use VS Code's own chrome and theme variables.

**Tree views, CodeLens, command palette, status bar**: `VS-Code.html`
- **Factory activity-bar container** with tree views: My work, Tasks, Pull requests to review, Teammates, Commons channels (restricted ones show a lock).
- **CodeLens** above code changed by the current task: "Task TK-118 · Story ST-311 … · open technical design".
- **Command palette** "Factory:" actions:
  - Pick up task.
  - Hand task to a coding teammate.
  - Take back task.
  - Open technical design.
  - Open test cases.
  - Post to the Commons.
- **Status bar item** (persimmon): "TK-118 · Bo working · $0.41". Clicking it opens run detail.

**Webview panels**: `VS-Webview.html`. The same components themed to the editor: approval gate (compact), run detail summary, PR evidence pack, technical design preview and incident page.

**Markdown record editing**: `VS-Markdown.html`
- **Editor:** records open as `.md` files; front matter is highlighted.
- **Properties panel:** front-matter fields as a form.
- **Stale banner:** "Someone changed this; review their changes. Ada saved r4 on the server 2 minutes ago", with Compare and Take theirs and reapply mine.
- **Sign-in:** through VS Code's Accounts menu.

### 9.14 Chrome studio side-panel extensions

There are five separate side-panel extensions, one per studio: **KombuisCo Product**, **KombuisCo Design**, **KombuisCo Build**, **KombuisCo Ops** and **KombuisCo Security**. Each detects where the user is (Jira, Target Process, Bitbucket or Figma) and shows that page's KombuisCo context, or lets them work in the panel without leaving the tab. Start with the overview, `XP-Overview.html`: it holds the site-by-extension table, the detection states, the switcher and the rules.

**Shared shell** (400 px)
- **Header:**
  - the mark;
  - "KombuisCo" over "{STUDIO} STUDIO";
  - icon buttons: search (scoped to the studio), Needs you with a count for that studio only, the **extension switcher** (grid icon) and the account.
- **Two full-width tabs** under the header: **This page** and **{Studio} Studio**.
- **Detection bar** at the top of This page: host chip (Jira, Target Process, Bitbucket or Figma), what was found ("Epic WOS-311"), and a Linked or Not linked pill.

**Two modes**
- **This page:** KombuisCo reads only page identifiers: issue key, PR number, file path, Figma file key. It shows the linked factory record and actions that don't need leaving the tab.
- **Studio:** the studio's own queue: what needs you, work in progress and quick capture. It works on any page, and is where the panel opens when the page has nothing to show.

**Detection states** (the same in every extension)

| State | What the panel shows |
|---|---|
| Linked | The record's context |
| Detected, not linked | Link to a factory record / Create a record from this page / search |
| Not a page KombuisCo knows | The This page tab is greyed and the panel opens on Studio |
| Restricted record | Lock note plus "Ask {owner} for access" |
| Another studio owns this page | "This PR has more in KombuisCo Build" plus Open in KombuisCo Build |
| Signed out | One sign-in button, then back to the page |

**Switcher:** a menu of every installed KombuisCo extension with its Needs-you count, plus "Open the full factory". Switching keeps the page context.

**Rules**
- Never scrape page content unless the user selects text and chooses Capture.
- Write back (Push to Jira, comment sync, merge) only on a click, and say what will change.
- Use the shared components at side-panel size.
- Never redraw the host page. The reference screens show host pages as labelled grey wireframes beside the panel; they are not part of the design.

**Panels designed**

| File | Extension and site | Content |
|---|---|---|
| `XP-Product-Jira.html` | Product on a Jira epic (Target Process feature: same) | Linked EP-042 with compact flow, owner, teammates (live), cost; **stories in sync** (Push to Jira / Pull in for differences); product gate mini card with Review and approve; **capture from this page** (selected text → feedback or idea); Commons thread with quick post |
| `XP-Product-Figma.html` | Product on a Figma design file (UX) | Linked prototype UX-17; selected frame → stories (link or unlink); accessibility check for this frame with issues; design-system mismatches; comments synced both ways |
| `XP-Product.html` | Product, Studio mode | Needs you (gate, design-system proposal, question); feedback triage one card at a time with the teammate's suggested link; ideas to score or merge; my epics; quick capture |
| `XP-Design-Bitbucket.html` | Design on a Bitbucket `openapi.yaml` | Contract CT-23: changes against the previous version (added, changed, removed · breaking); consumers and acknowledgements with Notify; ADRs behind the file; Architecture Reviewer advice |
| `XP-Design-Figma.html` | Design on an unlinked FigJam board | Not-linked card (Link, Create, search); "KombuisCo can read this board": boxes matched to the system model as C4, unknown items to add, Import as C4 context |
| `XP-Design.html` | Design, Studio mode | Blocked design gate with reason; questions waiting on Design (Answer / Make it a decision); ADRs to accept; reviewer findings; my design work |
| `XP-Build-Bitbucket.html` | Build on a Bitbucket pull request | PR-218 with the opening teammate; evidence (tests, coverage, cost; AI review, security review, gates); traces to story, task and technical design; **Merge as Stevie** (people only); live preview |
| `XP-Build-Jira.html` | Build on a Jira story | ST-311 with compact flow; tasks with Hand to Bo / Take over / Run; acceptance-criteria coverage; sync conflict with Resolve |
| `XP-Build.html` | Build, Studio mode | Needs you (PR review, approve spec, flaky tests, technical design); runs on the line; my tasks with Hand to Bo / Pick up; Stop all runs |
| `XP-Ops-Jira.html` | Ops on a Jira change request | Release REL-2.3 with compact flow at go-live; rollout step bar, health tiles with limits, release teammate watching, Stop rollout; go-live gate votes; change details from the factory |
| `XP-Ops.html` | Ops, Studio mode | Live incident with commander and the runbook step waiting for approval (Approve step); rollout; alerts; infrastructure changes to review |
| `XP-Security-Bitbucket.html` | Security on a Bitbucket pull request (restricted) | Restricted note; the Critical finding blocking the merge with the teammate who found it; where it is in the diff; retest progress per payload with Retest again / Tell Bo; the gate it also blocks |
| `XP-Security.html` | Security, Studio mode | Severity counts; Needs you (scope file, risk acceptance); running engagement with live log and **Halt**; open findings |

**Chrome manifest:** each extension is its own package with a `side_panel` entry and host permissions limited to the sites it reads. Use the favicon set for icons, with the toolbar badge showing that studio's Needs-you count.

---

## 10. Key flows (build these end to end)

| # | Flow | Screens in order |
|---|---|---|
| 1 | Idea to approved product package | Feedback inbox (highlight) → Ideas (promote) → Epic page (teammates drafting, readiness passes) → UX prototype → Product gate → approve in Side panel gate |
| 2 | Design package | Design work item → Solution architecture → ADRs → Design gate (Architecture Reviewer findings; blocked until ADR accepted; approve or send back with reason) |
| 3 | Task to merged code | VS Code: hand task to coding teammate → The line → Run detail → Pull request (evidence pack, AI and security review, live preview) → person merges |
| 4 | Build package and go-live | Build gate → Go-live gate (assigned approvers) → Releases and go-live (canary, live health, automatic rollback state) |
| 5 | Incident to defect | Operations alert → Incident (evidence, likely causes, runbook step approved by the commander) → Production feedback (routed) → Defects in Build |
| 6 | Security finding | PR blocked by Critical → Build gate blocked → Findings (High: accept risk with expiry) → Engagements (retest) → finding closed |
| 7 | Commons conversation | Commons: coding teammate posts Question → Router pulls in the product owner → answer becomes a Decision linked to the story → story updated |
| 8 | Hire a teammate | Roster → Hire flow (template, configure, evaluate, activate) → Improvement proposals (approve) |
| 9 | Sync conflict | Context card shows conflict → Console: Sync conflicts (pick a version) |

## 11. Data shapes (front matter examples)

```yaml
# epics/EP-042.md
id: EP-042
type: epic
title: Wave picking
status: waiting-for-approval   # draft | in-progress | waiting-for-approval | approved | sent-back | done
studio: product
gate: product-package
owner: priya.naidoo
approvers: [priya.naidoo, stevie.booysen]
goal: G2
initiative: pick-faster
release: R3
score: { method: rice, value: 42, rank: 2 }
teammates: [ada, juno]
cost: { spent: 4.18, budget: 15 }
revision: 14
sync: { system: jira, key: WOS-311, synced_at: 2026-12-05T13:18:00Z }
links: { from: [ID-077, FB-1180], to: [DP-042] }
```

```yaml
# gates/PP-042.md
id: PP-042
type: gate
gate: product-package          # product-package | design-package | build-package | go-live
record: EP-042
route: { from: product, to: design }
requested_by: priya.naidoo
requested_at: 2026-12-03T09:00:00Z
target_hours: 24
contents: [{ ref: EP-042#prd, status: approved }, { ref: stories, count: 8, status: ready }]
checks:
  - { name: Every story has acceptance criteria, must_pass: true, passed: true, reason: 8 of 8 stories }
votes:
  - { person: priya.naidoo, vote: approve, at: 2026-12-04T16:42:00Z }
  - { person: stevie.booysen, vote: null }
next_teammates: [rafa, mira]
```

```yaml
# teammates/bo.md
id: bo
name: Bo
job_title: Coding teammate
studio: build
model: { default: sonnet, escalate_to: opus }
owner: lindiwe.dube
stage: active                  # draft | onboarding | evaluation | active | paused | retired
budget: { daily: 8, monthly: 160 }
avatar: { ground: mint, hair: crop }
skills: [typescript-services, contract-first-apis, tests-from-ac, small-prs, migrations]
```

## 12. States and copy for empty, loading and error

- **Empty:** says what appears here and who fills it, often a teammate. Example: "Nothing needs you. Approvals and questions for you land here. Teammates keep working meanwhile."
- **Loading:** skeleton blocks in the shape of the content. No spinners. Shimmer stops under reduced motion.
- **Error:** says what failed and that work is safe, plus Try again. Example: "Couldn't load approvals. The factory API didn't answer in 10 seconds. Your work is safe."

## 13. Suggested build order

1. Tokens (`--af-*`, light, dark, compact), fonts bundled, icon set.
2. Core components: status pill, model badge, teammate and human chips, cost meter, record card, list toolbar, data table, `af-state`.
3. App shell: studio rail, studio menu, utility row, budget card; side-panel shell.
4. Home: For you and Approvals inbox, with `<af-approval-gate>` (full and compact) and the four gates.
5. Epic page (record page, properties, markdown editor, traceability, flow breadcrumb).
6. Build Studio (line, run detail, PR with diff viewer and evidence pack), then the other studios.
7. Commons, Teammates, Console.
8. Chrome extension surfaces: first the main extension, then the five studio side-panel extensions on a shared shell and page detector (§9.14).
9. VS Code: tree views, status bar, webviews, markdown properties.

## 14. Notes and open items

- **Not wired in the reference screens:** filter pills, view toggles, saved views and density are drawn but do nothing. Implement them.
- **Interactive reference behaviour** (approve, send back, rollback, runbook step, accept risk, hire steps) is described in §9. Where the markup holds several states, `data-state` names the state.
- **Sample data:** names (Priya Naidoo, Marco Venter, Lindiwe Dube, Sam Pillay, Thandi Mokoena; teammates Ada, Juno, Rafa, Mira, Bo, Tess, Otto, Sable, Kit), IDs, costs and metrics are made up for the designs.
- **Element prefix:** the brief uses `af-`. Switch to `kr-` if the code should match the KombuisCo brand; decide before building.
- **Web portal:** whether it's retired is still open. The same components serve it either way.
