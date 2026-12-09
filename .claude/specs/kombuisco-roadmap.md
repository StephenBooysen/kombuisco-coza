---
type: Roadmap
title: 'Kombuis: the build against the final design, trackable roadmap'
description: The single roadmap from today's code to the final Kombuis design. Each phase links to its spec folder in .claude/specs/; the owner's decisions and the change log are kept here.
tags: [kombuisco, specs, roadmap]
---

# Kombuis: the build against the final design, trackable roadmap

> **Owner:** the project owner. **Target:** `.claude/steering/` (the rules and the target design) and `.claude/steering/design/` (the new UI design, with the gap review in `.claude/steering/design-gap.md`).
> **Status legend:** `[ ]` open · `[~]` in progress · `[x]` built with tests, waiting for review · `[v]` verified by the owner · `[-]` deferred.
> **Rule:** each phase starts from its spec, ends with its test script passing, and stops for the owner's review. Only the owner marks `[v]`.
> **Names:** the platform is **Kombuis**; the project is **kombuisco**. Code identifiers keep their current names until K19 (D2).

---

## Part 0: decisions

### 0.1 The owner's decisions

Each decision is recorded once, here, and in the steering document or spec that it changes.

- [x] **D1. Restore deleted files? No, we start again.** The old steering documents and NooblyJS specs stay out. The `kombuisco-*` steering documents and the design folder are the source.
- [x] **D2. Names (revised 2026-12-08).** The platform is **Kombuis**; the project is **kombuisco**. What people see says Kombuis, read from `src/brand.js`. Code identifiers (`nooblyjs-ai-*`, `NOOBLY_*`, cookies, folders, `startKombuisCo`-style functions) change in K19, in one change.
- [x] **D3. Clients.** The web portal is kept for Admin only; the Electron window and the Microsoft Teams app are removed (K19). The Chrome extension and the VS Code extension stay. **One Chrome extension** (decided 2026-12-08), not five.
- [x] **D4. Sign-in (revised 2026-12-08).** **Local sign-in first, then Google.** Microsoft Entra ID is added later, for the corporate edition.
- [x] **D5. Integrations (revised 2026-12-08).** Jira, Bitbucket, Target Process and Figma are **in scope** for the first build (K06). Each runs as its own service and works only through `system/kombuisco/integrations/<system>/`. Git sync for code is part of K06.
- [x] **D6. Folder.** Local disk. Direct edits are allowed; the watcher treats them as changes with no revision check.
- [x] **D7. Live updates.** Server-sent events (`GET /v1/events`).
- [x] **D8. Ideas portal.** Public, no sign-in. Built in K10 to the new design.
- [~] **D9. Stack and sandboxes (revised 2026-12-08).** Models come from the `nooblyjs-core` AI service (CHG-006). **Sandboxes run on the local VM from the infrastructure accelerator** (`nooblyjs-accl-infrastructure`), Node.js only for now. **Still open:** data residency, semantic search, compliance and audit retention.
- [x] **D10. Autonomy (revised 2026-12-08).** Teammates never merge or approve. **People may merge**, through the write gate, with the Owner's switch on (K12). L3 auto-merge stays removed (K05.6).
- [x] **D11. Security (revised 2026-12-08).** Critical findings block merge and go-live with no expiry. **A High risk accepted by an approver expires**, and must be accepted again when it lapses (K14). The Security Lead is a named person in `settings/access.yaml` (decided 2026-12-06).

### 0.2 Answers to the design gap review (2026-12-08)

The full table with the reasons is in `.claude/steering/design-gap.md` §16. These are the phases they change.

| # | Answer | Phase |
| --- | --- | --- |
| G1 | One Chrome extension | K07A (follow-ups) |
| G2 | Merging allowed for people, through the write gate | K12 |
| G3 | High risk accepted by an approver expires | K14 |
| G4 | Integrations in scope; the data folder is updated | K06 |
| G5 | The platform is Kombuis, the project is kombuisco | Done in CHG-026; K19 for identifiers |
| G6 | Strategic themes, value streams and lean portfolio management in scope | K09 |
| G7 | Local sign-in first, then Google | K17 |
| G8 | Infrastructure accelerator on a local VM | K13 |
| G9 | New Home and Platform; no Campaigns | K08, K13 |
| G10 | The public ideas portal is made | K10 |

**Standing rules (owner, 2026-12-08):**

- The new design is the target for every screen. Each screen's structure and layout is matched to it.
- Documents follow OKF (front matter, generated indexes).
- **Screens read everything from the data folder.** No screen hardcodes records, names or sample content. Each app's folders are initialised from the seed.

### 0.3 Open items (not decided)

- **Default prioritisation method** for product scorecards: `[PLACEHOLDER: owner to confirm]` (K10).
- **Figma scope:** the connector reads boards and files for context and C4 import (K06); whether it writes is open.
- **D9:** data residency, semantic search, compliance and audit retention.

---

## Part 1: the phases, in order

Status is per phase. The spec folder holds the requirements, design and tasks; each phase's test script is at the end of its `tasks.md`.

**Build order (owner, 2026-12-08: start with Product Studio).** The phase numbers are identities, not the order of work. The order is:

1. **K08** Shell, navigation and layouts. Product Studio's screens sit on its rail and layouts, so it is built first, in the part Product needs.
2. **K09** Product Studio: the portfolio layer.
3. **K10** Product Studio: discovery and delivery, and the public ideas portal. Its Jira and Figma links attach when K06 lands.
4. **K06** Integrations (Jira, Bitbucket, Target Process, Figma; git sync).
5. **K07** Clients: owner review (built; waits for the owner), then **K07A** client follow-ups.
6. **K11** Design Studio, then **K12** Build Studio and the merge write, **K13** Ops Studio, **K14** Security capability.
7. **K15** Commons, **K16** Teammates and the improvement loop, **K17** Console and sign-in.
8. **K18** Verify, previews and autonomy, **K19** Migration and cutover, **K20** later features (not scheduled).

The **Depends on** column still lists what each phase needs. K10 no longer waits for K06 to start; only its Jira and Figma links do.

| Phase | Name | Spec folder | Size | Depends on | Status |
| --- | --- | --- | --- | --- | --- |
| K01 | Brand, tokens and the component library | `kombuisco-01-brand-and-components` | L | — | [v] built, verified |
| K02 | Factory API contract and the files store | `kombuisco-02-api-and-store` | XL | K01 | [v] built, verified |
| K03 | Identity and access | `kombuisco-03-identity-and-access` | M | K02 | [v] built, verified |
| K04 | Commons and the teammate registry | `kombuisco-04-commons-and-teammates` | XL | K02, K03 | [v] built, verified |
| K05 | Approvals, gates and assigned approvers | `kombuisco-05-approvals-and-gates` | L | K04 | [v] built, verified 2026-12-07 |
| K06 | Integrations: Jira, Bitbucket, Target Process, Figma; git sync | `kombuisco-06-integrations` | XL | K02, K03, K05 | [ ] scheduled (was deferred; in scope by G4) |
| K07 | Clients: Chrome extension and VS Code extension | `kombuisco-07-clients` | XL | K01, K02, K03 | [x] built 2026-12-07, waiting for review |
| K07A | Client follow-ups: one side panel per studio, VS Code tree views, context card, quick capture | `kombuisco-07a-client-follow-ups` | M | K07, K08 | [ ] scheduled |
| K08 | Shell, navigation and layouts (data-driven) | `kombuisco-08-shell-and-layouts` | L | K01, K02, K05 | [v] verified by the owner 2026-12-09 |
| K09 | Product Studio: the portfolio layer | `kombuisco-09-product-portfolio-layer` | XL | K02, K04, K05, K08 | [x] built 2026-12-09, waiting for the owner's review |
| K10 | Product Studio: discovery and delivery, public ideas portal | `kombuisco-10-product-discovery-and-delivery` | XL | K08, K09 (Jira and Figma links need K06) | [ ] scheduled |
| K11 | Design Studio | `kombuisco-11-design-studio` | XL | K05, K08, K10 | [ ] scheduled |
| K12 | Build Studio, the merge write | `kombuisco-12-build-studio-and-merge` | XL | K06, K08, K11 | [ ] scheduled |
| K13 | Ops Studio: platform, releases, operations, incidents, feedback | `kombuisco-13-ops-studio` | XL | K06, K08, K12 | [ ] scheduled |
| K14 | Security capability | `kombuisco-14-security-capability` | XL | K05, K08, K12 | [ ] scheduled |
| K15 | Commons: channels, digest, restricted channels, reply budget | `kombuisco-15-commons` | M | K04, K08 | [ ] scheduled |
| K16 | Teammates and the improvement loop | `kombuisco-16-teammates-and-improvement` | L | K04, K08 | [ ] scheduled |
| K17 | Factory Console and sign-in | `kombuisco-17-console-and-sign-in` | XL | K03, K06, K08 | [ ] scheduled |
| K18 | Verify, repair, previews, QA and autonomy | `kombuisco-18-verify-previews-autonomy` | XL | K12, K13, K14 | [ ] scheduled |
| K19 | Migration and cutover | `kombuisco-19-migration-and-cutover` | L | all above | [ ] scheduled |
| K20 | Later features (ranks 5 to 12, not scheduled) | `kombuisco-20-later-features` | L | K18 | [ ] not scheduled |

**Order of work.** K06 and K07A can run after K05 and K07 respectively. K08 is the foundation for every screen, so it comes before the studios. K09 before K10. K11 to K14 run in studio order, each using the approval-gate pattern from K05. K15 and K16 can run alongside K11 to K14. K17 needs K06 (integration health) and K08. K18 needs the studios. K19 closes the rename and retires the old clients.

---

## Part 2: what is built and stays

- The files-only store under `data/` (APP-1) and the lifecycle engine in `src/lifecycle/`.
- The Jira and Bitbucket reads (`src/services/devtools/`) and the write gate (`src/services/devtools/writes.js`).
- The Security, Infrastructure and Operations apps, with their refusals and approvals (NooblyJS phases 19, 21, 22, 23).
- The public ideas page (`/product/f/<token>`, Phase 25a); K10 restyles it.
- The model boundary: models only through the AI module (`nooblyjs-core/ai`) and `checkAgentWork()`.
- K01 to K05 (components, API, identity, Commons and teammates, approvals and gates) and K07 (the Chrome and VS Code clients, waiting for review).

## Part 3: what is retired

Retired only when its phase is done, never before:

- The Electron window (`apps/electron/`), K19.
- The Microsoft Teams app and bot (`src/teams/`, `apps/msteams/`), K19.
- The web portal as a client for teams. It stays for Admin only (D3), K17.
- Local sign-in as the only sign-in path. It stays first in the order (G7). Removal is not planned.
- The Campaigns page and its rail item (G9), K08.
- The old Home items Overview, Lifecycle and Teams & roles (G9), K08.
- The NooblyJS identifiers (`nooblyjs-ai-*`, `NOOBLY_*`, cookies), K19.

---

## Part 4: change log

Bugs and small changes are recorded here as `BUG-NNN` and `CHG-NNN`. A bug fix starts with a failing test. A commit message starts with the ID.

- **CHG-025** (before this roadmap): the last change recorded in the earlier roadmap.
- **CHG-026** (2026-12-08). **The platform is Kombuis; the project is kombuisco.** Every standalone "KombuisCo" in `src/`, `public/`, `apps/`, `test/`, `scripts/`, `app.js` and `README.md` now reads "Kombuis"; `src/brand.js` is the source. Code identifiers that contain the name (`startKombuisCo`) stay until K19. Extension copies re-synced with `clients:sync`.
- **CHG-027** (2026-12-08). **Merge rule changed.** CLAUDE.md and the shared rules: people may merge through the write gate; teammates never merge. The merge write is K12.
- **CHG-028** (2026-12-08). **Screens read from the data folder.** A governing rule in CLAUDE.md and the shared rules: no screen hardcodes content; app folders are initialised from the seed.
- **CHG-029** (2026-12-08). **Steering updated to the final target.** Eleven steering documents gained a dated section "Decisions of 2026-12-08" and the contradicted sentences were corrected (sign-in order, integrations, one Chrome extension, merge, expiry, Home, Campaigns, the public portal, the value layer, the local VM).
- **CHG-033** (2026-12-09, in K09). **The portfolio layer lives in the Product folder, through `/v1`; the catalogue is imported once and its page retired.** Owner decisions of 2026-12-09. The factory core keeps the records of K09 (products, themes, value streams, portfolios, goals, initiatives, portfolio epics, and the settings `products.yaml`, `themes.yaml`, `portfolios.yaml`) in `DATA_DIR/product/` (an *area* of its store, `src/kombuisco/store/layout.js`), with the one index and event log; the Product app's own files in the same folders (no `type`) are never indexed. Products move from `products/<id>/product.md` to `product/products/<id>.md` at the next start (their work stays). At the first start after K09, the Product app's `catalogue.yaml` (themes, portfolios, value streams, products, portfolio epics) and its objectives (CHG-018, as goals) are copied into the portfolio layer once; the frame's switcher and Platform's portfolio budgets read the portfolio layer (`host.service('portfolios')`), and the old Portfolios page is replaced by K09's. The older pages (ideas, specs, the board) read the catalogue until K10. A go/no-go is a K05 gate of kind `go-no-go`.
- **CHG-032** (2026-12-08, in K08). **The frame's switcher picks a portfolio, not a product.** A portfolio holds the products, objectives and epics, so the sidebar's switcher lists Product Studio's portfolios (`GET /api/v1/shell/portfolios`, over `host.service('product').portfolios()`) and the pages get `ctx.portfolio` and `ctx.onPortfolio()`. Owner decision, `.claude/steering/design-gap.md` §16-11; K08 R2.3 and K09 R4.3 updated.
- **CHG-031** (2026-12-08). **Build order: Product Studio first.** The owner asked to start with Product Studio. Order: K08, K09, K10, then K06, K07 review and K07A, then K11 onward (see Part 1). K10's hard dependency on K06 is removed; its Jira and Figma links wait for K06.
- **CHG-030** (2026-12-08). **This roadmap and the specs K06 to K20 written.** The earlier roadmap and phase specs were replaced by this set, which follows the final design. Each spec's `tasks.md` has the test script for its phase.
- **BUG-008** (2026-12-08, found in K08). **The e2e host ignored its list of apps.** `test/e2e/serve.js` wrote `hosted-apps.yaml` to the old `config/` folder, so the e2e host started the seed's apps instead (no `hello` and `throwing` stubs). It writes `system/config/hosted-apps.yaml` now. Failing test first: `shell.spec.js` "the hosted stub app renders inside the frame".
- **CHG-034** (2026-12-09). **The design is aligned with its restored names; the gap review moved out of the design folder.** Commit `f4763ac` restored the export's artboard names (`P-Strategy.dc.html`, `GateDesign.dc.html` and so on; 90 artboards). Every artboard a spec cites exists under that name. The gap review moved from `steering/design/design-gap.md` (removed from the folder in `f4763ac`, because a re-export replaces the folder) to `.claude/steering/design-gap.md`, and its references now point there. CLAUDE.md and the shared rules: the "65 reference screens" count and `KOMBUISCO-DESIGN-BRIEF.md` (no longer in the repository) are replaced by the 90-artboard export and its naming by studio. The UI brief's paste-in note names the artboards `Main`, `Components` and `Tokens`. Code comments in `public/kombuisco/` and the client copies pointed at removed `screens/` and `styles/` folders; they now name the artboards. No behaviour changes.
