---
type: Gap analysis
title: 'KombuisCo: gap from the existing platform to the new UI design'
description: Screen by screen, token by token and decision by decision comparison of the new design export in `.claude/steering/design/` (90 artboards) with the steering documents, the roadmap and the code as it stands, with the phase that closes each gap.
tags: [kombuisco, design, gap-analysis, target]
---

# KombuisCo: gap from the existing platform to the new UI design

> **Status:** written 2026-12-08 from the design export in `.claude/steering/design/` (`canvas.json`, 90 `.dc.html` artboards). Spot-checked 2026-12-09 against the export as restored under its own names (commit `f4763ac`): every artboard name the specs cite exists, and the main findings still hold (the design says "Kombuis", 90 artboards, Merge on 23 artboards, the portfolio concepts). The rest of the review was not re-checked. This file lives here, beside the design and not inside it, because a re-export replaces the design folder.
> **Compared with:** the design brief (`kombuisco-ui-brief.md`), the studio and architecture steering documents, the roadmap and phase specs (read from git `HEAD`, see §2), and the code in the working tree (`src/`, `public/`, `apps/`).
> **Read it with:** the roadmap (`.claude/specs/kombuisco-roadmap.md`). Every gap names the roadmap phase that closes it, or says that no phase covers it yet.

## 1. Summary

**What is already there.** The visual foundation matches. The palette values in `public/kombuisco/tokens.css` are the design's values (accent `#C2471F`, teal `#2B7F86`, the warm greys, the dark set), the type scale tokens exist, the fonts are bundled, the brand mark uses the same two colours, and every shared component the design names exists in the code under the `kr-` prefix except the side-panel context card (§3, F-21). The gate pattern (checks, evidence, votes, cost, Approve, Send back with a reason of at least 12 characters, and the teammates who start next) is built. So are "The line" board with the same nine stations, the Commons with its seven post types, "Needs you", "Stop all runs" and the Chrome and VS Code clients (K01 to K05 and K07).

**What is missing.** The gaps are screens and decisions, not foundations:

- **Product Studio** has the largest new scope. The design adds a portfolio layer that no steering document or spec describes: strategic themes, value streams, portfolio epics with lean portfolio management (funnel, WSJF, go/no-go), and a products register with per-gate approvers. It also has no Prioritisation screen, no Releases screen with capacity, and no public Ideas portal.
- **Design Studio** has four screens with no built equivalent (design work items, system design, contracts with OpenAPI and AsyncAPI diffs, and decisions as ADRs). Its quality and threat-model section is only partly covered.
- **Build Studio** has no Tasks screen and no Technical designs screen. Its Pull requests screen carries a **Merge** button, which conflicts with the rule that no write merges (§9).
- **Ops Studio** has no production Feedback router, no drift alerts and no runbook-approval steps on incidents.
- **Security** has no Overview, no Engagements (ethical hacking runs with a kill switch), and no Scope files. Its Findings screen shows an expiry on accepted risk, which conflicts with D11.
- **Commons** lacks the restricted-channel lock, the daily digest, and the AI reply budget. **Teammates** lacks the improvement proposals. **Console** lacks the sync-conflict screen and the quality-gate defaults.
- **Shell:** the design's top-bar search (Ctrl K), product switcher and notification centre have no code and no roadmap item.

**Decisions the owner has to make first** (§16). Ten of them block parts of the build. The most important are the Merge button, the risk-acceptance expiry, whether there are one or five Chrome extensions, the product name, and whether strategic themes, value streams and lean portfolio management are in scope at all.

**Sample content.** The design's sample data uses a sample product name, real retail chain names, a real-looking tenant domain and cloud resource names. CLAUDE.md requires Acme Retail in test fixtures and no sample data in product code (CHG-019). None of the design's sample text should be copied into the product or its fixtures (§14).

## 2. Read this first: the state of the working tree

These findings are about the repository, not the design. Checked 2026-12-09; the list below is the state then.

- **The deleted `.claude/` files are back.** On 2026-12-08 the working tree had 202 tracked files deleted (the old design files, the roadmap, the phase summaries). On 2026-12-09 the tree was clean and the design was committed under its restored names, so this is resolved.
- **The design export is tracked.** `steering/design/` holds the 90 `.dc.html` artboards named by studio (for example `P-Strategy.dc.html`, `GateDesign.dc.html`), with `canvas.json`, `ds/`, `_runtime/` and the export's README. The earlier zip and the `kombuisco-ui-screens/` folder are gone.
- **This file moved out of the design folder** (commit `f4763ac` had deleted it there). It is now `.claude/steering/design-gap.md`; every reference points to that path.
- **Names in the design differ from CLAUDE.md:** the design says "Kombuis" and "Kombuis Software Factory", and its brand page says "NooblyJS brand colours". CLAUDE.md says KombuisCo (D2).
- **The design folder is an export.** Its README says a re-export replaces its contents, so nothing that is ours goes inside it.

## 3. Foundations: tokens, brand, components and shell

Status key: **Covered** (built and matching), **Partial** (built, but part of the design is missing or not verified), **Gap** (missing), **Conflict** (design and documents disagree; needs a decision).

| ID | Area | The design | The code today | Status | Closed by |
| --- | --- | --- | --- | --- | --- |
| F-01 | Product name | "Kombuis" and "Kombuis Software Factory" in headers, sign-in and brand page; brand page says "NooblyJS brand colours" | `src/brand.js`: KombuisCo (D2, CHG-001) | Conflict | Owner decision D2 (§16-5); re-export the design |
| F-02 | Token prefix | 64 tokens named `--af-*` | `--kr-*` in `public/kombuisco/tokens.css` (K01); the code's name per D2 and ADR-002 | Conflict | Keep `--kr-*`; tell the design to rename (K17 for identifiers) |
| F-03 | Palette | Light and dark values, accent, teal, status tones, tier colours | Same values under `--kr-*` (checked: accent, teal, bg, ink, muted, warning, danger, dark bg) | Covered | K01 |
| F-04 | Type scale | Page, section, card, body, label, caption, mono, with weights and sizes | `--kr-type-page`, `-section`, `-card`, `-label`, `-caption`, `-mono`, `-table`, `-stat`, `-eyebrow`, `-lead` exist. Sizes not compared value by value | Covered (sizes to check) | K01 |
| F-05 | Fonts | Bricolage Grotesque, Figtree, JetBrains Mono; bundled | Bundled under `public/kombuisco/fonts/` with licences | Covered | K01 |
| F-06 | Density | Comfortable and compact (`--af-pad-card`, `--af-row-y`, `--af-gap`) | Density tokens in `tokens.css`, switched by `data-density` | Covered | K01 |
| F-07 | Dark theme and VS Code | Dark set; VS Code webviews follow the editor theme | `[data-theme="dark"]`, `prefers-color-scheme` and `body.vscode-dark` in `tokens.css` | Covered | K01, K07 |
| F-08 | Brand mark | Persimmon pot with three teal steam wisps; favicon without legs; lockups for sign-in, dark and mono | `public/kombuisco/brand/` has the mark, mark-dark, mark-mono, lockup and a favicon folder. Colours match (`#C2471F`, `#2B7F86`). Geometry not compared | Covered (geometry to check) | K01 |
| F-09 | Status words | Every status a word plus an icon (Waiting for approval, Blocked, Done, Sent back…) | `kr-status-pill`, `kr-severity-badge` | Covered | K01 |
| F-10 | Record card | Needs-you marker, approvers, teammate avatars, cost | `kr-record-card` | Covered | K01 |
| F-11 | Status pill, human chip, teammate chip | Teammate chip has avatar, job title, model, state | `kr-status-pill`, `kr-human-chip`, `kr-teammate-chip`, `kr-model-badge` | Covered | K01, K04 |
| F-12 | Approval gate card | Checks, evidence, votes, cost, Approve, Send back with reason, next teammates | `kr-approval-gate` with `checks`, `evidence`, `approvers`, `cost`, `next`, `blockedReason`; reason minimum 12 characters; `kr-send-back`, `kr-delegate` | Covered | K01, K05 |
| F-13 | Evidence pack, diff viewer | Summary, tests, risks, cost; side-by-side or inline diff | `kr-evidence-pack`, `kr-diff-viewer` | Covered | K01 |
| F-14 | Trace chain, delivery breadcrumb | Story > design > task > PR > test > run > release; Product > Design > Build > Ops | `kr-trace-chain`, `kr-flow-breadcrumb` | Covered (use per page to check) | K01 |
| F-15 | Run card and stepper | Stations, current station, model, cost, Needs you | `kr-run-card`, `kr-run-stepper` | Covered | K01, Factory |
| F-16 | Cost meter, budget card | "$0.29 of $20" everywhere | `kr-cost-meter`, `kr-budget-card` | Covered | K01 |
| F-17 | Commons post | Seven typed posts, author, replies, linked records | `kr-commons-post`; the seven type labels are in the code | Covered | K04 |
| F-18 | Sync badge | Linked key, last synced, conflict marker | `kr-sync-badge` | Covered | K01 |
| F-19 | Empty, loading, error | Friendly copy, skeletons, no spinners, retry | `kr-state` | Covered (copy to check) | K01 |
| F-20 | Kill switch | "Stop all runs", stops every run, engagement and rollout | `kr-kill-switch` and the "Stop all runs" control | Covered (scope to check: engagements and rollouts) | Factory; K12 for engagements |
| F-21 | Component: context card | `<af-context-card>`: the factory record for the Jira, Bitbucket, Target Process or Figma page in the side panel | No `kr-context-card` component | Gap | K07 follow-up (no roadmap item yet) |
| F-22 | Component: floor tile, wave row | `<af-floor-tile>`, `<af-wave-row>` on the floor screen | Not in the code | Design-only | Product-specific sample; not a platform component. Drop, or keep as the product's own components |
| F-23 | Components not drawn by name in the design | Budget, list toolbar, kanban, data table, markdown editor, properties, vote, model badge, avatar stack | All exist as `kr-*` components | Gap in the design | Ask the design to name and specify them (design deliverable 2) |
| F-24 | Top bar: search | Search records, people and teammates, Ctrl K | No top-bar search in the frame (`../nooblyjs-core/public/ui/`) or the modules. The factory core has BM25 search at the API (K02) | Gap | No roadmap item. Add it |
| F-25 | Top bar: product switcher | Switch between products | The portfolio switcher at the top of the studio's sidebar (K08) | Built, changed | §16-11: a portfolio, not a product, since a portfolio holds the products, objectives and epics |
| F-26 | Top bar: notifications | Bell with a list of events | Not found in the frame. The Chrome manifest has `notifications` permission, so the extension side is partial | Gap | K07 follow-up; no roadmap item for the web frame |
| F-27 | Top bar: "Needs you", spend, user menu | Counter, "Factory spend today $0.29 of $20", user menu | "Needs you", "Stop all runs" and "Factory spend today" strings are in the frame and the modules. User menu not checked | Covered (menu to check) | K05, Factory |
| F-28 | Left rail: order and items | Home, Product, Design, Build, Ops, Security, Commons, Teammates, Console. Each studio's items in a fixed order | The code's rail has Home, Product, Design, Factory (Build), Infrastructure, Security, Operations (Ops), Teammates, Platform, Commons, and the hidden Development app. Order not compared (`data/system/config/hosted-apps.yaml` is not in this checkout) | Conflict | §16-9 (Platform and Infrastructure are separate rail items in the code; the design folds them into Ops, and has no Console item) |
| F-29 | Side panel at 360 to 420 px | Every screen works in a side panel, a full tab and a VS Code webview | Chrome side panel exists (MV3 manifest). Responsive behaviour of each screen not checked | Partial | K07, K08 to K11 |
| F-30 | Accessibility | WCAG 2.2 AA, targets at least 24 px (44 px for primary), focus outline, reduced motion | Playwright with axe in the e2e suite (CLAUDE.md). Target sizes and reduced motion not checked | Partial | Existing e2e; check per screen |

## 4. Home

| ID | Screen | The design | The code today | Status | Closed by |
| --- | --- | --- | --- | --- | --- |
| H-01 | Navigation | Four items: For you, Approvals inbox, Activity, Metrics | Seven items: For you, Overview, Lifecycle, Approvals, Activity, Metrics, Teams & roles (`src/built-in-apps.js`) | Conflict | §16-9. Keep Overview, Lifecycle and Teams & roles or drop them |
| H-02 | For you | Needs you (4 items with actions), my work table, teammates working for me with budget, recent Commons replies | `public/js/modules/home.js`, page exists; contents not compared line by line | Partial | K05, K08 |
| H-03 | Approvals inbox | List and Board, studio filters, saved views, "Over target" and "Gates only" filters, delegate; items are gates, merges and risk acceptances | The inbox with studio filters, saved views and Board (K05.7); `kr-delegate` | Partial. Merge and risk-acceptance items to check (§9) | K05; K10; K12 |
| H-04 | Activity | Everything, People, Teammates; filters for product, studio, who, types, following; list and timeline; saved views | Activity module exists; filters not compared | Partial | K08 to K11 |
| H-05 | Metrics | DORA's five, approval turnaround per gate, SLO attainment, cost by studio, rework by studio; period selector | DORA metrics in `src/services/metrics/facts.js` and `compute.js`. Approval turnaround and rework by studio not checked | Partial | Metrics (built); K11 for SLO views |

## 5. Product Studio

The design's Product rail: Strategy, Feedback, Ideas, Prioritisation, Roadmap, Releases, Epics, UX, plus Portfolios, Products, Strategic themes, Value streams, Portfolio epics and the Epic create wizard. The code's Product nav: Overview, Portfolios, Roadmap, Feedback, Ideas portal, Product (board), Specs, UX Design, UI Design, Reviews, Handoffs, Settings.

| ID | Screen | The design | The code today | Status | Closed by |
| --- | --- | --- | --- | --- | --- |
| P-01 | Strategy | Vision, goals G1 to G3 with key results as meters, "Link epics", initiatives table with progress | No Strategy screen. CHG-017 (2026-12-07) removed the standalone strategy documents, and CHG-018 moved objectives into their portfolio. The roadmap says a product's vision and positioning belong to the product (PM-STR-01, K08) | Conflict | §16-6. Build the strategy screen in K08 as the product's own vision, goals and initiatives, or keep objectives in Portfolios and change the design |
| P-02 | Feedback inbox | Source, customer, importance, status, link to idea; highlight a passage and link it; untriaged count | `public/js/modules/`, `product/` Feedback page exists (Phase 25a) | Partial (highlight and link to check) | K08.2 |
| P-03 | Ideas | Votes, RICE score, status, promote to roadmap, merge duplicates, duplicate notice | Ideas appear on the Feedback page and the public ideas portal. No internal Ideas screen with scorecard or merge found | Gap | K08.3 |
| P-04 | Ideas portal (public) | Not designed. The design has only the internal Ideas screen | Public portal at `/product/f/<token>` (Phase 25a, D8) | Design gap | Add a design artboard for the public page (K08.10; spec R8) |
| P-05 | Prioritisation | Features ranked by a scorecard against goals; drivers as columns; "Why first" panel; compare two | No nav item | Gap | K08.4 |
| P-06 | Roadmap | Now, Next, Later; timeline; strategy view; swimlanes by initiative; drag to plan; read-only share link | Roadmap page exists (Now, Next, Later from items) | Partial (timeline, swimlanes, share to build) | K08.5 |
| P-07 | Releases | Releases with capacity (21 of 34 points), move scope, planning cards and timeline | No Product releases screen. Ops has Releases (different purpose) | Gap | K08.6 |
| P-08 | Epic page (PRD) | Problem, goals, non-goals, stories with acceptance criteria, UX, risks, where it came from and goes, definition-of-ready checks (6 of 6), teammates drafting, Commons | Specs, spec, document, business case and elicitation pages exist. Definition-of-ready panel and traceability chain not checked | Partial | K08.7 |
| P-09 | UX: flows | Flows per epic as diagrams, decision points, comments, linked stories | `ux.js` page exists | Partial | K08.8 |
| P-10 | UX: prototypes | Live preview with device sizes, numbered comments on a spot, linked stories | `ui.js` page exists. Pins and device sizes not checked | Partial | K08.8 |
| P-11 | UX: design system | Tokens and components counts, component board, change proposals (DSP-12 and similar) with status | No design-system proposal screen found | Gap | K08.8 |
| P-12 | UX: accessibility and research | WCAG 2.2 AA criteria table with results, usability findings with severity and record fix | No screen found | Gap | K08.8 |
| P-13 | Product package gate | Full gate card with artifacts, checks, evidence, approvers, what happens after approval | Same pattern (F-12) | Covered | K05, K08.9 |
| P-14 | Portfolios | Portfolio cards: products, value streams, themes, budget; "New portfolio"; tick which products deliver each value stream | `portfolios.js` page exists, with objectives in the portfolio | Partial (value streams and themes missing) | K08 |
| P-15 | Strategic themes (new) | Name, horizon, executive owner, status (Proposed, Active, Achieved, Retired), measures with baseline, target and now; portfolios that support each theme | Not in any steering document, spec or the code | Gap, and a new concept | §16-6 |
| P-16 | Value streams (new) | Steps per stream, which product delivers each step, target and actual flow time, throughput | Not in any steering document, spec or the code | Gap, and a new concept | §16-6 |
| P-17 | Products register (new) | List of products with stage (Discovery, In build, Live, Sunset, Retired), owner, value streams, syncs, teammates, budget; product edit with general, lifecycle, value streams, integrations, environments, gate approvers, teammates, move or retire | No products register. The steering documents require approvers per work item (application architecture, Authentication); the per-product approver settings are new | Gap | K08 (new sub-item), §16-6 |
| P-18 | Portfolio epics and lean portfolio management (new) | Funnel (Captured, Reviewing, Analysing, Ready, Implementing, Done) with size and WSJF; a go/no-go decision between stages; WIP limit per portfolio (3 implementing); hypothesis template (For, Who, The, Is a, That, Unlike, Our solution); business outcomes; MVP | Not in the steering documents as such (the product studio lists WSJF as one scorecard option, and asks which default to use), not in any spec or the code | Gap, and a new concept | §16-6 |
| P-19 | Epic create wizard | Four steps: Basics, Hypothesis, Scope, Size and submit; the new epic goes into the funnel | Not found | Gap (depends on P-18) | §16-6 |

## 6. Design Studio

| ID | Screen | The design | The code today | Status | Closed by |
| --- | --- | --- | --- | --- | --- |
| D-01 | Design work item | DW-042: intake checklist, open questions, early-look advice, Ask Product, teammates, cost, traceability | No work-item screen. The Design nav has Architecture, Business requirements, Solution architecture, Functional analysis, Stories and Handoff to the Factory | Gap | K09 |
| D-02 | Business requirements | BPMN process drawn by a teammate, business rules with IDs (BR-07), glossary, trace to stories | `requirements` page exists (Business requirements). BPMN, rule IDs and glossary not checked | Partial | K09 |
| D-03 | Solution architecture | arc42 sections 1 to 12, C4 context rendered from text, options analysis with a chosen option | `architecture` and `solution` pages exist. arc42 structure and options analysis not checked | Partial | K09 |
| D-04 | System design | Components, data model, runtime sequences per affected system | No screen | Gap | K09 |
| D-05 | Contracts | OpenAPI and AsyncAPI with diff against the last version, change list, consumers and their acknowledgement, notify consumers | No screen | Gap | K09 (the steering says OpenAPI 3.1 for the Factory API; application architecture, item 8) |
| D-06 | Decisions (ADRs) | Decision list (MADR), status (Proposed, Accepted, Superseded), accept, supersede, comment | No ADR screen in the factory (the repository's `.claude/adr/` is not the factory's register) | Gap | K09 |
| D-07 | Quality and threats | Quality scenarios with verification method; STRIDE threats with mitigations linked to tasks | Security threat models exist (a different view, built from code). No design-side STRIDE section | Partial | K09, K12 |
| D-08 | Design package gate | Gate card with Architecture Reviewer findings, ADR readiness check, contract acknowledgements; Approve disabled while a must-pass check fails | Gate pattern (F-12) handles a blocked Approve (`blockedReason`). The reviewer findings section is not in the pattern | Partial | K05, K09 |

## 7. Build Studio

| ID | Screen | The design | The code today | Status | Closed by |
| --- | --- | --- | --- | --- | --- |
| B-01 | Technical designs | One per epic per system; Draft and Accepted; accept by the application architect; template sections | Factory's Engineering group: "Application architecture" and "Engineering sign-off" pages. Not one record per system | Partial | K10 |
| B-02 | The line | Stations queued, triage, spec, approve, build, verify, review, security, repair; empty stations folded; Finished today | `line.js` page exists. Nine stations match the design. Folding and "Finished today" not checked | Covered (to check) | Factory (keep the design) |
| B-03 | Runs and run detail | Runs table; run detail with station stepper, cost per station, agents per station, retry from a station, live output, checks, artifacts | `runs.js`, `run.js` exist; `kr-run-stepper`. Cost per station and retry from a station not checked | Partial | Factory; K10 |
| B-04 | Inbox (factory) | Approve the spec, run stopped, dismiss | `inbox.js` exists | Covered | Factory |
| B-05 | Campaigns | Campaigns across many repositories with the design's artboard | `campaigns.js` exists. The design does not put Campaigns on the rail | Conflict (placement) | §16-9 |
| B-06 | Tasks | Task list, graph and board; PR-sized tasks; dependencies; definition of done; assign to a teammate, take over, hand back | No Tasks screen in the web app. The VS Code commands exist (Pick up a task, Hand a task to a coding teammate, Take a task back) | Gap (web) | K10 |
| B-07 | Pull requests | PRs waiting for review with evidence, AI review and security review results, gates, live preview, diff, **Merge (people only)** | `pull-requests` page exists; `kr-evidence-pack`, `kr-diff-viewer`. Live preview is K15. **The Merge button conflicts with the write gate** (§9) | Partial, and Conflict | K10, K15; §16-2 |
| B-08 | Testing | Test plan; acceptance-criteria coverage matrix (criterion by level); runs by level; flaky tests waiting for a tester to quarantine | Test group: Test approvals, Test runs, Coverage. Quarantine decision flow and the matrix not checked | Partial | K10; K14 |
| B-09 | Defects | Each defect linked to story, test and run; severity suggested by a teammate and set by the test lead; "from production" links | `defects` page exists; `kr-severity-badge`. Suggest-then-set split and production link not checked | Partial | K10; K11 |
| B-10 | Build package gate | Release candidate, test completion report, SBOM, deployment notes; blocked while a must-pass gate fails or a Critical finding is open | Gate pattern (F-12). Build-package content and the Critical block rule (D11) to be added | Partial | K10; K12 |

## 8. Ops Studio

| ID | Screen | The design | The code today | Status | Closed by |
| --- | --- | --- | --- | --- | --- |
| O-01 | Platform | Environment catalogue (preview per pull request, test, staging, production) with version and drift; infrastructure change list (plan, policy, cost, approve); diff of the plan; golden paths | Infrastructure app: Environments, Designs, Provisioning runs, Testing in environments, Blueprints, Cost, Policies. Drift and the change approval with plan and policy not found | Partial | K11 |
| O-02 | Drift alerts | Drift detected with "Adopt into code" or "Revert" | Not found | Gap | K11 |
| O-03 | Releases and go-live | Release plans, the go-live gate (staging results, rollout steps, change risk, runbook, open issues), rollout progress with canary health and automatic rollback | Operations app: Releases, Deployments, release page. Go-live gate uses the gate pattern. Canary progress and rollback UI not found | Partial | K11; K16 |
| O-04 | Operations | SLOs and error budgets, alerts with their runbooks, cost by environment | `slos.js` exists. Alerts and runbooks not in the nav. Cost by environment in the Infrastructure cost page | Partial | K11 |
| O-05 | Incidents | Live incident: timeline, severity, commander (a person), teammates' evidence, ranked causes, suggested runbook steps with Approve, updates, close, post-incident review | `incidents.js`, `incident.js`, Outcome reviews exist. Runbook step approval and ranked causes not found | Partial | K11 |
| O-06 | Feedback (production signals) | Signals routed to Build, Platform or Product, with evidence and fix status; merge duplicates; a person confirms routes to Product | No screen. Outcome reviews is a different thing | Gap | K11 |

## 9. Security

| ID | Screen | The design | The code today | Status | Closed by |
| --- | --- | --- | --- | --- | --- |
| S-01 | Overview | Open findings by severity and product; engagements running; items blocked by Critical findings | No Overview. The Security nav has Threat models, Findings, Risk register and Policies | Gap | K12 |
| S-02 | Findings | Severity, status (Triaged, Accepted risk, Fixed, Rejected), proof of exploit, reproduction, suggested fix, retest; accept risk with an expiry (approver, High only); request retest | `findings.js`, `finding.js` exist. The design's status set and retest are not checked. **Accept risk with an expiry conflicts with D11 (permanent)** | Partial, and Conflict | K12; §16-3 |
| S-03 | Engagements | Ethical hacking runs in white, grey and black box modes, scope, target, live log, budget, halt (kill switch) | No screen | Gap | K12 |
| S-04 | Threat models | Built from code and the running system; gaps against the design; rebuild | `threat-models.js`, `threat-model.js` exist | Partial | K12 |
| S-05 | Scope files | Hosts, accounts and environments in and out of scope; approval by the Security Lead and the product approver | No screen | Gap | K12 |
| S-06 | Risk register and policies | Not in the design | Both exist in the code | Code only | Keep, or add to the design |
| S-07 | Security teammates | Security Tester teammate (Sable in the design) with budget and a live log | Teammate app exists; a Security Tester role is not checked | Partial | K12 |

## 10. Commons

| ID | Screen | The design | The code today | Status | Closed by |
| --- | --- | --- | --- | --- | --- |
| C-01 | Channels | Grouped as Workspace, Systems, Work items, Topics, Restricted, Direct; counts; "Write a post", "Link a record" | Channels page and channel page exist (`public/js/modules/commons.js`). Groups not found in the code | Partial | K04 (to check) |
| C-02 | Post types | Working on, Question, Advice, Proposal, Decision, Blocker, Handover, each with its own label and icon | All seven labels found in the code | Covered | K04 |
| C-03 | AI reply budget | "2 of 6 AI replies used" on AI-only threads | Not found | Gap | K04 (no roadmap item named) |
| C-04 | Restricted channels | Lock marker on security findings and incident channels | Restricted security channel exists (`src/built-in-apps.js` comment). Lock marker not found | Partial | K04, K12 |
| C-05 | Daily digest | One digest per channel, written by the Commons teammate at 07:00 | Not found | Gap | K04 (no roadmap item named) |
| C-06 | For me | Posts addressed to me | "For me" nav item | Covered | K04 |

## 11. Teammates

| ID | Screen | The design | The code today | Status | Closed by |
| --- | --- | --- | --- | --- | --- |
| T-01 | Roster | Cards and list; filters; state; budget today; owner; lifecycle stage (draft, onboarding, evaluation, active, paused, retired); Hire; Improvement proposals link | Team roster (`roster.js`) exists. Lifecycle stages not checked | Partial | K04, K13 |
| T-02 | Profile | Role, skills from the Skill Library, knowledge packs, memory (personal and team), model and escalation, budget, timesheet, recent work, evaluation scores | `profile.js`, `team-memory.js`, `billing.js` exist. Skill Library and knowledge packs not checked | Partial | K04, K13 |
| T-03 | Hire | Five steps: role template, name and face, model and skills, owner and budget, evaluate and activate | `hire.js` exists. Evaluation before activation not checked | Partial | K04; K13 |
| T-04 | Improvement proposals | Proposed changes to a teammate's skills or memory, with before and after and evidence from graded runs; owner approves or rejects | No screen | Gap | K13 |

## 12. Factory Console

| ID | Screen | The design | The code today | Status | Closed by |
| --- | --- | --- | --- | --- | --- |
| C-O1 | Edition and sign-in | Corporate edition, Microsoft Entra ID, tenant, allowed domains | Sign-in page with "Sign in with your identity provider" and a Microsoft account option. Editions as in `settings/auth.yaml` (application architecture) | Partial | K03; §16-7 |
| C-O2 | Access and roles | Person, role, approves (all gates or one gate) | Roles in `settings/access.yaml` and `src/kombuisco/identity/` (K03). Screen not checked | Partial | K03 |
| C-O3 | Model routes and budgets | Role by default model, escalation, daily cap; factory spend this month | Teammate settings and billing exist. Routes table not checked | Partial | K04 |
| C-O4 | Quality-gate defaults | Must-pass and should-pass checks per gate | Not found | Gap | K05 follow-up (no roadmap item named) |
| C-O5 | Integrations | Jira, Bitbucket and Target Process with health, last sync and conflict count | Jira and Bitbucket reads and the write gate exist. Target Process is out of the first build (D5). Health and last-sync screen not found | Partial, and Conflict | §16-4 |
| C-O6 | Sync conflicts | Both versions side by side; the merge teammate's proposal with confidence; use Jira, use factory, use the proposal, or edit | Not found. The steering documents describe it (application architecture, Integration services) | Gap, and Conflict with D5 | K06 is deferred; §16-4 |
| C-O7 | Audit log | Filterable by what, who and record; export CSV | Audit log exists (platform) | Partial | Platform; check the export |
| C-O8 | Kill switch | Stops every run, engagement and rollout; a resume needs an admin | Kill switch exists. Engagements and rollouts are not built yet | Partial | Factory; K11; K12 |

## 13. Extensions and sign-in

| ID | Surface | The design | The code today | Status | Closed by |
| --- | --- | --- | --- | --- | --- |
| X-01 | Chrome extensions | **Five** side-panel extensions, one per studio (Product, Design, Build, Ops, Security), each with "This page" and "Studio" modes | **One** MV3 extension with one side panel (`apps/chrome-extension/manifest.json`) | Conflict | §16-1 (the brief and APP-3 say one) |
| X-02 | Context card on Jira, Bitbucket, Target Process, Figma | Linked factory record at the top of the panel, with actions | Context by issue key (K07, `external` list). Figma: not built. Target Process: out of the first build (D5) | Partial, and Conflict | §16-4 |
| X-03 | Notifications and toolbar badge | Five events; badge counts items that need me | Manifest has `notifications` and `alarms`. The badge and the five events not checked | Partial | K07 |
| X-04 | Quick capture | Select text on a Jira page and save as feedback or an idea | Not found | Gap | K07 follow-up (no roadmap item named) |
| X-05 | VS Code: activity bar | "Factory" container with five tree views: My work, Tasks, Pull requests to review, Teammates, Commons channels | One view container and one view, "KombuisCo" (`apps/vscode-extension/package.json`) | Gap | K07 follow-up |
| X-06 | VS Code: commands | Pick up, hand to a coding teammate, take back, open technical design, open test cases, post to the Commons | 13 commands, including pick up, hand to a teammate, take back, open the technical design, post to the Commons and open a channel. "Open test cases" not in the list | Covered (test cases to add) | K07 |
| X-07 | VS Code: status bar | Current task, teammate running it, cost so far | Not checked | Partial | K07 |
| X-08 | VS Code: webviews | Run detail, approval gate, PR evidence, technical design preview, incident page | Webviews not checked | Partial | K07; K10; K11 |
| X-09 | VS Code: markdown editing | Records open as markdown; properties panel; a banner when the record changed on the server | Steering describes the virtual file system (application architecture, VS Code extension); not checked in code | Partial | K07 |
| X-10 | Sign-in screen | Corporate: "Sign in with Microsoft", with the tenant. The community edition shows Google | Google first, then Entra later (D4). Both editions are in the steering documents | Conflict on order | §16-7 |

## 14. Design-only, code-only and sample content

**Design-only items** (in the design, not in the steering documents or the roadmap): strategic themes, value streams, lean portfolio management with WSJF and go/no-go, the products register with per-product gate approvers, the four-step epic wizard, the context card, the floor tile and wave row, the Figma integration as a side-panel source, and a Console section for Target Process and Figma health. Each is in §16 for a decision.

**Code-only items** (in the code, not in the design): Ops Policies and Risk register; Product Settings; Teammate Timeline and Team board; Infrastructure Blueprints; Operations Outcome reviews; the Platform app (repositories, containers, secrets, members). Decide whether each stays. The design has no place for them.

**Items the design leaves out on purpose, which is consistent with decisions:** the Teams app and bot (D3), the Electron window (D3), local sign-in (D4, dev only), and automatic merge (D10). Their absence is correct.

**Sample content in the design:**

- The design's sample product, its sample personas, real retail chain names, a real-looking tenant domain and cloud resource names (a specific cloud region, a Cloud Run service, Pub/Sub and Cloud SQL) appear on most screens.
- CLAUDE.md requires Acme Retail's story in the test fixtures and no sample data in product code (CHG-019, `test/no-sample-story.test.js`).
- Do not copy the design's sample text into fixtures, seed folders or the product. Re-skin the artboards with the Acme Retail story or keep them as design-only examples.
- The cloud resources in the infrastructure screens are a separate question. The steering documents say sandboxes are micro-VMs from `nooblyjs-accl`, and D9 leaves data residency open (§16-8).

## 15. Gaps no roadmap phase covers

These need a roadmap item before the owner can schedule them:

1. Top-bar search (Ctrl K) and the product switcher (F-24, F-25).
2. Notification centre in the web frame (F-26).
3. The context card component (F-21).
4. Internal Ideas screen with scorecard and merge (P-03). K08.3 names it, so it is covered by K08 but not as a separate item.
5. Prioritisation screen (P-05). K08.4 covers it.
6. The Product Releases screen with capacity (P-07). K08.6 covers it.
7. Design-system proposals and accessibility research screens (P-11, P-12). K08.8 covers UX only in part.
8. AI reply budget, the daily digest and the restricted-channel lock (C-03, C-04, C-05).
9. Quality-gate defaults in the Console (C-O4).
10. Drift alerts (O-02).
11. Figma as an integration source (X-02).
12. VS Code tree views (X-05) and quick capture (X-04).

## 16. Decisions for the owner

Each decision changes what gets built, so the owner decides before the phase that depends on it. Ask in the order given.

**Answered by the owner, 2026-12-08.** The answers below replace the questions above. What each one changes is in the rule or the item named.

| # | Answer | What it changes |
| --- | --- | --- |
| 1 | **One Chrome extension.** | X-01 closed. The five-extension design is not built; the one side panel is extended per studio. |
| 2 | **Merging is allowed, for people only**, through the write gate. Teammates and services never merge. | CLAUDE.md and the shared rules updated. B-07 and X-02 now need a merge write, which is not built yet (a new roadmap item). |
| 3 | **High risk accepted by an approver expires.** The design's expiry stands. | S-02. D11 changes from "permanent" to "expires". Needs an expiry date field and a re-approval when it lapses. |
| 4 | **Correct:** the integrations in the design are in scope (Jira, Bitbucket, Target Process, Figma). **Update the data folder** to hold them. | C-O5, C-O6, X-02. The layout is in CLAUDE.md: `system/kombuisco/integrations/<system>/`. Figma's scope is to confirm when its phase is planned. |
| 5 | **The platform is Kombuis. The project is kombuisco.** | Done in this change: every standalone "KombuisCo" in the code, tests, extension manifests and rules now reads "Kombuis". Code identifiers stay until K17. F-01 closed. |
| 6 | **Bring strategic themes, value streams and lean portfolio management into scope.** | P-15 to P-19 in scope. Needs a spec (K08 or a new phase) before it is built. |
| 7 | **Local sign-in first, then Google.** Entra later (D4 unchanged for Entra). | X-10 and C-O1 closed. The order of sign-in is local, then Google. |
| 8 | **Use the infrastructure accelerator on a local VM** (`nooblyjs-accl-infrastructure`). | §14 and D9 closed for the sandboxes. Data residency stays open for the models (D9). |
| 9 | **The new Home and Platform, and no Campaigns.** | H-01, F-28, B-05. Home follows the design's four items. Platform is the design's Platform screen. Campaigns leaves the rail. Built in the structure and layout pass. |
| 10 | **Make the public ideas portal.** | P-04 closed. The portal exists (Phase 25a); it is restyled to the new design in K08.10, with the design's public page as the reference. |
| 11 | **The switcher picks a portfolio, not a product**: a portfolio holds the products, objectives and epics. | F-25. The frame's switcher (K08) lists Product Studio's portfolios and sets the portfolio for every studio's screens (`ctx.portfolio`). K09's portfolios (`product/portfolios/`) become its list. |

**Standing rules from the owner (2026-12-08):**

- The design is the target for every screen (you deleted the old design concept). The structure and layout of each screen will be matched to the new design in the next pass.
- Documents return to OKF format (front matter and generated indexes), as CLAUDE.md requires.
- Screens read everything from the data folder. Nothing is hardcoded on a screen. The app folders are initialised from the seed, as the rest are. Recorded in CLAUDE.md and the shared rules.

1. **Chrome extensions: one or five?** The design shows five (one per studio). The brief and APP-3 say one. (X-01)
2. **Merge.** The Pull requests screen and the Jira and Bitbucket context show a **Merge** button for people only. CLAUDE.md says the write gate has no write that merges or deletes, and D10 says people merge. Decide where the merge happens: a link that opens Bitbucket, or a write through the gate that the code does not yet have. (B-07, X-02)
3. **Risk acceptance expiry.** The design requires an expiry date on accepted High risk. D11 says a High risk accepted by the approver is permanent. (S-02)
4. **Integrations shown in the design.** The Console and the context cards show Jira, Bitbucket, Target Process and Figma. D5 takes Jira and Target Process sync out of the first build, and only git sync is in. Confirm which integrations appear in the first build and whether Figma is one of them. (C-O5, C-O6, X-02)
5. **The name.** The design says "Kombuis", CLAUDE.md says KombuisCo (D2). Confirm KombuisCo and have the design re-exported. (F-01)
6. **New product concepts.** Strategic themes, value streams, lean portfolio management (funnel, WSJF, go/no-go, WIP limit), the products register with per-product gate approvers, and the strategy screen versus Portfolios. None is in the steering documents, and the steering documents ask which prioritisation method is the default (product studio, open question 4). Decide whether these enter the product or are left out. (P-01, P-15 to P-19)
7. **Sign-in order.** The design shows the corporate edition (Microsoft) first. D4 says Google first and Entra later. Confirm the order. (X-10, C-O1)
8. **Cloud target.** The design's infrastructure screens use one cloud provider and its services. The steering documents use micro-VM sandboxes and leave data residency open (D9). Decide whether the design's cloud examples are a real target or sample content. (§14)
9. **Navigation.** The design's Home has four items; the code's has seven. The design's rail folds Platform and Infrastructure into Ops, has no Console item, and places Campaigns nowhere. Decide the rail order and whether Overview, Lifecycle, Teams & roles, Platform and Campaigns stay. (H-01, F-28, B-05)
10. **Public ideas portal.** The steering documents (D8) make it public and without sign-in. The design shows only the internal Ideas screen. Ask for a design of the public page. (P-04)

## 17. Suggested order of work

Each step names the roadmap phase. Adding new items to the roadmap is the owner's call.

1. **Before K08:** decisions 5, 6 and 9 (name, the new product concepts, navigation). Add the top-bar search, product switcher, notifications and context card to the roadmap (§15). Update K08 for strategic themes, value streams and the products register, if decision 6 says yes. Add K08 items for Ideas (internal), Prioritisation, Releases and the design-system and accessibility screens if they are not already there.
2. **K07 follow-ups** (the Chrome and VS Code clients, waiting for review): decision 1; the context card; the VS Code tree views; quick capture; the notifications badge.
3. **K08 Product Studio:** P-01 to P-19 as decided. Keep the gate pattern (P-13), which is built.
4. **K09 Design Studio:** D-01 to D-07. The design's artboards for these exist.
5. **K10 Build Studio:** B-01, B-06 and B-07 (after decision 2), B-08 to B-10. Keep The line (B-02) and Runs (B-03).
6. **K11 Ops Studio:** O-01 to O-06, and C-O8 (kill switch for rollouts).
7. **K12 Security:** S-01 to S-05, S-02 after decision 3.
8. **K13 Improvement loop:** T-04, and T-01 to T-03 where they need graded runs.
9. **K17 migration and cutover:** the prefix (F-02) and the names (F-01) move in one change, as D2 says.

## 18. How this was checked, and its limits

**Method.** I rendered each of the 90 `.dc.html` artboards with headless Chromium (Playwright from the repository's `node_modules`) at 1440 px, and read the visible text. No page raised a script error. I used a local HTTP server on `127.0.0.1:8765` for this, and I stopped it afterwards. The text is what the design shows, not its layout.

**Read.** The design brief in full; the roadmap and the K08 spec from git `HEAD`; the headings and the sections on screens, clients, sign-in and conflicts in the steering documents; and in the code the navigation definitions (`src/built-in-apps.js`, the app `index.js` files, `src/apps/factory/src/services/hosted.js`), the component files, `tokens.css`, the Chrome manifest, the VS Code `package.json` and the lists of each app's pages.

**Not done.**

- **No visual comparison.** The running app was not started, and no screenshot of the code was compared with the design. Layout, spacing, icon choice and responsive behaviour are not compared. Items marked "to check" or "not checked" need a look at the running app.
- **Not every steering document was read in full.** I read the headings and the sections each gap depends on.
- **Not every code screen was opened.** A page marked "exists" has been found, not compared.
- **No change was made** to the design, the steering documents, the roadmap or the code.
