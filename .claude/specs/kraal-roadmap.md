---
type: Roadmap
title: 'Kraal: the build against the target design, trackable roadmap'
description: Every piece of work that moves the build from today's NooblyJS code to the Kraal target design in .claude/steering/kraal-*.md and .claude/steering/design/, in order, each with a spec in .claude/specs/.
tags: [kraal, specs, roadmap]
---

# Kraal: the build against the target design, trackable roadmap

> **Created 2026-12-05.** This is the tracker for the Kraal target design. It turns `roadmap.md` Phase 35 ("Align the
> build with the Kraal target design") into numbered work, each with a spec (requirements → design → tasks) in
> `.claude/specs/kraal-NN-<name>/`. Phase 35 in `roadmap.md` stays the record; this file is where its work is tracked.
>
> **Sources.** Target design: `.claude/steering/kraal-architecture.md` (A1 to A8), `kraal-application-architecture.md`
> (APP-1 to APP-6 and the conflicts table), the five studio docs, `kraal-teammates.md`, `kraal-security-and-gaps.md`
> (the ranked features and the Security capability), `kraal-ui-brief.md`, and the UI design brief with its 65 reference
> screens in `.claude/steering/design/` (`KRAAL-DESIGN-BRIEF.md`, `screens/`, `styles/`, `brand/`). Where the brief and a
> studio doc disagree on a screen, the brief wins for layout and copy; the studio doc wins for behaviour.
>
> **How to use it.** Work top to bottom inside each part. Status on each line: `[ ]` open · `[~]` in progress ·
> `[x]` done with tests · `[v]` verified by the owner (only the owner ticks `[v]`). Sizes: **S** under a day, **M** a few
> days, **L** a week or more, **XL** several weeks, split before building.
>
> **Stop rule.** Each phase ends with its test script passing and a stop for the owner's review, as in the working
> agreement in `CLAUDE.md`. No phase starts before its `[CONFIRM]` decisions are answered.

---

## Part 0: decisions the owner must answer first

Nothing in parts 1 to 4 can be finished until these are answered. Each answer is recorded in the steering doc it affects
(`kraal-*.md`) and ticked here by the owner.

- [ ] **D1. Restore the deleted files?** On 2026-12-05 the working tree lost 125 tracked files: all of `.claude/specs/`
      and eight steering docs (`roadmap.md`, `product.md`, `tech.md`, `structure.md`, `stack.md`, `factory-product.md`,
      `design.md`, `nooblyjs-ai-shared-rules.md`). Git HEAD (`7ef7e67`) still has them. Restore from git, or confirm they
      were removed on purpose and say what replaces them. This file and the new specs do not depend on the answer, but
      `CLAUDE.md` names the steering docs as the source of truth, so the choice matters.
- [ ] **D2. Product name in code.** Rename package folders and identifiers (`nooblyjs-ai-*`) now or later?
      Recommendation: rename user-visible strings now (K01), identifiers later (K24). Brief §14 also asks: `af-` or `kr-`
      element prefix? Recommendation: `kr-`, because the brief says "switch to `kr-` if the code should match the Kraal brand".
- [ ] **D3. Clients.** Retire the web portal, keep it for administration, or keep it for people who cannot install an
      extension (architecture open question 1)? Keep the Electron window (question 2)? Keep the Microsoft Teams app
      (approvals from Teams cards)? Recommendation: keep the portal for Admin only, drop Electron, keep Teams.
- [ ] **D4. Sign-in.** Standard edition is Google (APP-4); corporate is Entra ID. Is local sign-in kept for development
      only? Can one installation accept Google and Entra together (question 6)? Which edition is built first?
- [ ] **D5. Target Process.** Confirm it is back in scope (question 3; dropped on 2026-10-11). Is the first sync
      Jira and Bitbucket, with Target Process after?
- [ ] **D6. Folder location and direct edits.** Local disk on the factory server or a shared drive (question 4)?
      May people edit the folder outside the API (question 5)? Recommendation: yes, and the watcher treats it as a change
      with no revision check, as the architecture says.
- [ ] **D7. Live updates.** Server-sent events (proposed) or keep socket.io (question 7)?
- [ ] **D8. Ideas portal.** Keep the public, sign-in-free ideas page (question 8)? The code already has
      `/product/f/<token>`; this confirms it stays and gets the Kraal look.
- [ ] **D9. Stack and sandboxes.** Models and data residency (question 1); container or micro-VM for Sandbox Runners
      (question 2); whether factories build only Node.js apps (question 3); semantic search (question 4); compliance,
      audit retention and SOC 2 or ISO 27001 (question 5). Blocks K12 (sandboxes) and K14 (Security) until answered.
- [ ] **D10. Autonomy.** Today's autonomy level L3 auto-merges. Confirm teammates never merge and people always do
      (the Kraal rule), which removes L3 auto-merge.
- [ ] **D11. Security decisions.** Confirm the Security Lead is a named person, that Critical findings block merge and
      go-live by default, and that High needs the item's approver to accept the risk with an expiry (decided 5 Dec;
      confirm the default expiry in days).

---

## Part 1: the phases, in order

Build order follows the dependency graph below. The first-release order of the five ranked features is fixed by the
owner: rank 1 (Security), then rank 2 (Improvement loop), then rank 3 (Verify and repair), then rank 4 (Previews), then
ranks 5 and 6. Ranks 7 to 12 are in the Later phase.

```mermaid
flowchart LR
  K01[K01 Brand and components] --> K02[K02 Factory API and store]
  K02 --> K03[K03 Identity]
  K02 --> K04[K04 Commons and teammates]
  K03 --> K05[K05 Approvals and gates]
  K04 --> K05
  K02 --> K06[K06 Integration services]
  K05 --> K06
  K01 --> K07[K07 Clients: Chrome and VS Code]
  K02 --> K07
  K05 --> K08[K08 Product studio]
  K06 --> K08
  K08 --> K09[K09 Design studio]
  K09 --> K10[K10 Build studio and sandboxes]
  K06 --> K10
  K10 --> K11[K11 Ops studio]
  K04 --> K12[K12 Security capability]
  K10 --> K12
  K12 --> K13[K13 Improvement loop]
  K10 --> K14[K14 Verify and repair]
  K11 --> K15[K15 Previews and app QA]
  K14 --> K15
  K14 --> K16[K16 Autonomy and risk analyzer]
  K15 --> K17[K17 Migration and cutover]
  K16 --> K17
  K13 --> K18[K18 Later features]
```

### K01. Brand, tokens and the component library (spec `kraal-01-brand-and-components`) · L

Goal: the Kraal look and the shared web components of brief §3 to §7, built before any screen. Brief build order steps 1 and 2.
Depends on D2, D3. Today: the frame is NooblyJS (`nooblyjs-core/public/ui/`), with no custom elements anywhere.

- [ ] K01.1 Brand: logo, mark, wordmark and favicon set from `design/brand/` in the frame, tab titles `Kraal · <screen>`,
      sign-in screen. No emoji in UI or content.
- [ ] K01.2 Fonts bundled with the app (Bricolage Grotesque 700/800, Figtree 400/500/600/700, JetBrains Mono 400/500).
- [ ] K01.3 Design tokens `--af-*` (or `--kr-*` per D2): light, dark, compact density; `prefers-color-scheme` and
      `data-theme` switching; VS Code theme mapping.
- [ ] K01.4 Core components of brief §7: `status-pill`, `severity-badge`, `model-badge`, `teammate-chip`, `human-chip`,
      `avatar-stack`, `vote`, `record-card`, `run-card`, `run-stepper`, `flow-breadcrumb`, `approval-gate`,
      `readiness-checks`, `evidence-pack`, `trace-chain`, `commons-post`, `cost-meter`, `sync-badge`, `diff-viewer`,
      `properties`, `markdown-editor`, `list-toolbar`, `data-table`, `kanban`, `state`, `budget-card`, `kill-switch`.
- [ ] K01.5 Accessibility: WCAG 2.2 AA, 2 px focus ring, 24 px targets (44 px primary), reduced motion stops pulse and
      shimmer, status is word plus icon.
- [ ] K01.6 Responsive: container queries; side panel 360–420 px, full tab 1280 px and up, below 860 px the rail hides.
- [ ] K01.7 `/dev/styleguide` renders every component in the state list of `design/screens/Components.html`.
- [ ] K01.8 Remove "Warehouse OS" and other sample-data strings from the frame, or keep them only in the seed.

**Test script.** Open `/dev/styleguide` in light and dark, compact and comfortable; every component shows every state in
`Components.html`. Run axe on the styleguide: no violations. Resize to 380 px and 1280 px: layout holds.

### K02. Factory API contract and the files store (spec `kraal-02-api-and-store`) · XL

Goal: the API is the product (APP-2): OpenAPI 3.1 for every route, revisions on every record, and the files store of
APP-1 with an in-memory index. Depends on K01 only for the styleguide. Today: Express routes serve the frame; no OpenAPI
for the platform; `chokidar` is a dependency but no watcher reads `data/`; ETag and If-Match exist in the Product and Infrastructure apps and the devtools client, not as one rule for every record.

- [ ] K02.1 OpenAPI 3.1 contract for `/v1` written first, covering `/products`, `/work-items`, `/artifacts`, `/approvals`,
      `/handovers`, `/teammates`, `/runs`, `/commons/channels`, `/posts`, `/settings`.
- [ ] K02.2 RFC 9457 problem details for every error.
- [ ] K02.3 Every record returned as front matter plus body, with `ETag` = revision; `PATCH` requires `If-Match`; a stale
      revision returns 409 with the current record.
- [ ] K02.4 Atomic writes (temporary file, then rename) and lock files for multi-file changes; shared store library for
      the core and the integration services.
- [ ] K02.5 In-memory index built at start-up, kept current by a file watcher; the index is never the source of truth.
- [ ] K02.6 Keyword search (BM25) over the index.
- [ ] K02.7 Append-only daily event log under `events/`, and `GET /v1/events` as server-sent events filtered by product,
      work item or channel (per D7).
- [ ] K02.8 Agent runs as one markdown file each, resumable after a crash.
- [ ] K02.9 Folder layout of `kraal-application-architecture.md` (`settings/`, `products/`, `commons/`, `teammates/`,
      `runs/`, `events/`, `integrations/`), with `.yaml` for settings and `.md` for records.
- [ ] K02.10 A contract test: every route in the OpenAPI file exists, and every route answers with the documented shape.

**Test script.** `PATCH` a story with a stale `If-Match`: 409 with the current record. Edit a markdown file by hand: the
index picks it up within a second. Delete the index: it is rebuilt from the files with no loss.

### K03. Identity and access (spec `kraal-03-identity-and-access`) · M

Goal: Google or Entra sign-in (APP-4), the access roles in `settings/access.yaml`, service identities for teammates and
integration services. Depends on K02. Today: Entra (`src/services/entra.js`), Google (`passport-google-oauth20`) and
local sign-in (`passport-local`) all exist, with roles that differ from the Kraal set.

- [ ] K03.1 Standard edition: Google OAuth 2.0 with OpenID Connect, allowed Workspace domains from `settings/auth.yaml`
      (the `hd` claim).
- [ ] K03.2 Corporate edition: Entra ID OpenID Connect, one tenant, access through Entra groups or app roles.
- [ ] K03.3 Authorisation code flow with PKCE; `POST /v1/auth/session` validates the ID token and issues a short-lived
      factory token carrying the person's roles.
- [ ] K03.4 Roles from `access.yaml`: Product Owner, Architect, Engineer, Tester, DevOps, Approver, Security Lead, Admin.
- [ ] K03.5 Teammates and integration services get their own service identities with scoped, short-lived credentials;
      a teammate can never hold Approver or Admin (rule in `kraal-application-architecture.md`).
- [ ] K03.6 Secrets referenced by name only; values come from the Secrets Vault or environment variables.
- [ ] K03.7 Local sign-in only when `NODE_ENV` is development, or removed (per D4).

**Test script.** A person outside the allowed domain is refused. A teammate token asked to approve a gate is refused and
the refusal is in the audit log.

### K04. Commons and the teammate registry (spec `kraal-04-commons-and-teammates`) · XL

Goal: the Commons message board (`kraal-teammates.md`) and teammates as versioned YAML definitions with file memory.
Depends on K02 and K03. Today: `src/services/chat.js` is team chat, not the Commons; `nooblyjs-ai-teammate` has
teammates, skills and runs; there is no Commons.

- [ ] K04.1 Channels: one per work item (`commons/channels/epic-EP-042/…`), per studio, and a restricted channel for
      Security findings until fixed.
- [ ] K04.2 Post types with icon and colour: working-on, question, advice, proposal, decision, blocker, handover.
- [ ] K04.3 Threads and replies; a send-back must carry a reason, posted to the record's thread.
- [ ] K04.4 Attention rules: a post notifies only the people or teammates named; AI reply budget per thread (e.g. 2 of 6).
- [ ] K04.5 Teammate registry: `settings/teammates/<id>.yaml` with role, instructions, allowed tools, model tier, context
      recipe, budget and evaluation suite; `stage` of draft, onboarding, evaluation, active, paused, retired.
- [ ] K04.6 Memory as one markdown file per note under `teammates/<id>/memory/`.
- [ ] K04.7 Skills as `SKILL.md` files; repo-specific rules override shared method but never core safety rules.
- [ ] K04.8 The sixteen starting agents of `kraal-architecture.md` (four per studio), mapped to the teammates the brief
      names (Ada, Juno, Rafa, Mira, Bo, Tess, Otto, Sable, Kit, Pia, Lindiwe's coding teammate Bo, and the rest).
- [ ] K04.9 Hire flow (template, configure, evaluate, activate) on the Teammates screens (`T-Hire.html`).

**Test script.** Post a question from a teammate in an epic's channel: a person's reply is threaded under it. A teammate in
`draft` cannot post to a live channel.

### K05. Approvals, gates and assigned approvers (spec `kraal-05-approvals-and-gates`) · L

Goal: four gates (product-package, design-package, build-package, go-live), each approved by the approver named on the
work item; people merge, never teammates. Depends on K03 and K04. Today: approvals come from roles (per the Phase 35
notes) and L3 auto-merges.

- [ ] K05.1 Approvers named per work item in its front matter; each must hold the Approver role.
- [ ] K05.2 Gate record `gates/PP-042.md` with checks (must-pass flag), votes, route and target hours (data shape in
      `KRAAL-DESIGN-BRIEF.md` §11).
- [ ] K05.3 Four gates as `<kr-approval-gate>` with states review, send-back, approved, sent-back, blocked (Approve
      disabled with a reason: "Can't approve until ADR-020 is accepted").
- [ ] K05.4 Delegate while away, recorded and visible in the audit log.
- [ ] K05.5 Teammates never merge and never approve; the Merge button does not exist for them.
- [ ] K05.6 Remove L3 auto-merge (per D10).
- [ ] K05.7 Approvals inbox (`Approvals.html`) with studio filters, saved views and Board or List.
- [ ] K05.8 Go-live gate: two approvers, one of them the item's assigned approver (today's `deploy` rule).

**Test script.** An item with an unaccepted ADR shows Approve disabled with its reason. A send-back without a reason is
refused. An agent asks to merge: refused, and the refusal is in the audit log.

### K06. Integration services: Jira, Bitbucket, Target Process (spec `kraal-06-integration-services`) · XL

Goal: separate processes that sync the files with the master systems, two-way, with field ownership and a merge teammate
(APP-6, architecture A8). Depends on K02 and K05. Today: Jira and Bitbucket reads and gated writes are in-process
(`src/services/devtools/`, `writes.js`); Target Process exists only in the legacy knowledge workflow; the forge adapter is
GitHub (`src/apps/factory/src/services/forge/`).

- [ ] K06.1 Three services (`jira-sync`, `bitbucket-sync`, `targetprocess-sync`), each its own process, restartable alone,
      working only through the factory folder.
- [ ] K06.2 Links file `integrations/<system>/links.md`: factory ID to system key and last revision on each side.
- [ ] K06.3 Field ownership per system in its YAML mapping; owned fields are never overwritten from the other side.
- [ ] K06.4 Inbound through the shared store library (bumps the revision); outbound found by revisions newer than the
      last one sent.
- [ ] K06.5 Merge teammate: merges when confident (status moves forward, non-overlapping text); otherwise writes
      `integrations/<system>/conflicts/` and posts a question in the work item's Commons channel.
- [ ] K06.6 Queue when a service is down; changes go out when it is back; the core keeps working.
- [ ] K06.7 Bitbucket forge adapter (pull requests, reviews, builds) beside the GitHub one; GitHub kept only if wanted.
- [ ] K06.8 Target Process: portfolio epics, features, user stories, releases (per D5).
- [ ] K06.9 Sync badge (`<kr-sync-badge>`) on every record, with "synced Xm ago" and conflict state.
- [ ] K06.10 Writes stay behind the write gate (`DEVTOOLS_WRITES`, Owner switch, write token) until the owner ticks
      the sync verified; tests never write (`test/fixtures/atlassian.js`).

**Test script.** Edit a story title in Jira: the markdown record changes within one sync. Change the same field on both
sides: the merge teammate merges a forward-moving status and writes a conflict file for overlapping text. Stop the Jira
service, edit a record, start it again: the change arrives once.

### K07. Clients: Chrome extension and VS Code extension (spec `kraal-07-clients`) · XL

Goal: the two clients of APP-3, both thin, both on the same components. Depends on K01 and K02, and on K05 for the gates
in the side panel. Today: `apps/edge` is a Manifest V3 side panel for Edge with a Jira reader, named NooblyJS; there is
no VS Code extension; `apps/electron` and `apps/msteams` exist (per D3).

- [ ] K07.1 Chrome extension (one MV3 build for Chrome and Edge), renamed from `apps/edge`, side panel as the main surface.
- [ ] K07.2 Context awareness: on a Jira issue, a Bitbucket pull request or a Target Process card, the side panel shows
      the linked factory record, its approvals, its Commons thread and teammate activity.
- [ ] K07.3 Extension pages for roadmap, approvals inbox, Commons and teammate management.
- [ ] K07.4 Notifications for approvals waiting, blockers and replies (`chrome.notifications`).
- [ ] K07.5 Side panel screens: For you, approval gate (compact), record card and Needs you counter (`SidePanelForYou.html`,
      `SidePanelGate.html`, `SP-Approvals.html`, `X-Notifications.html`, `X-SignIn.html`).
- [ ] K07.6 VS Code extension: tree views (my work items, tasks, pull requests waiting, teammates, Commons channels),
      commands (pick up a task, hand to a coding teammate, take back, open the technical design, post to the Commons),
      webviews for run detail and approvals (`VS-Code.html`, `VS-Webview.html`, `VS-Markdown.html`).
- [ ] K07.7 Status bar item (16 px, one colour) and activity-bar icon (`kraal-mark-mono.svg`).
- [ ] K07.8 Virtual file system: factory records open as markdown in the editor, saved through the API with its revision check.
- [ ] K07.9 Both clients use only the OpenAPI contract (K02.1); no private routes.

**Test script.** Open a Jira issue with a linked story in Edge: the side panel shows the story's gate. Open a story from the
VS Code tree, edit its body, save: a stale revision is caught and offered a merge.

### K08. Product Studio (spec `kraal-08-product-studio`) · XL

Goal: Strategy, Feedback, Ideas, Prioritisation, Roadmap, Releases, Epics and specs, UX, with the product package gate
(brief §9.3; `kraal-product-studio.md`, `kraal-product-studio-ux.md`). Depends on K05 and K06. Today: the Product app
(`src/apps/product/`) has ideas, feedback, roadmap, releases, objectives and the public ideas page (Phase 25a and 25b).

- [ ] K08.1 Strategy: vision, goals with key-result meters, initiatives table (`P-Strategy.html`).
- [ ] K08.2 Feedback inbox with sources, importance and link-to-idea (`P-Feedback.html`).
- [ ] K08.3 Ideas with votes, RICE score, duplicate notices and promote (`P-Ideas.html`).
- [ ] K08.4 Prioritisation with drivers and "Why first" (`P-Prioritise.html`).
- [ ] K08.5 Roadmap Now, Next, Later, timeline and strategy views with swimlanes (`P-Roadmap.html`).
- [ ] K08.6 Releases with capacity meters, "over by 7" when over (`P-Releases.html`).
- [ ] K08.7 Epic page (PRD, stories, UX, traceability chain, definition of ready 6 of 6) (`Epic.html`).
- [ ] K08.8 UX: flows, prototypes with numbered pins, design system, accessibility and research (`P-UXFlows.html`,
      `P-UXPrototypes.html`, `P-UXDesignSystem.html`, `P-UXAccessibility.html`).
- [ ] K08.9 One combined product package handed to Design (UI/UX is part of Product Studio).
- [ ] K08.10 Public ideas portal with no sign-in (per D8).

**Test script.** Promote a feedback item to an idea, then to an epic: the traceability chain shows every step. Hand the
product package to Design: the gate holds until approved by the item's approver.

### K09. Design Studio (spec `kraal-09-design-studio`) · XL

Goal: design work items, business requirements, solution architecture, system design, contracts, ADRs, quality and threats
(brief §9.4; `kraal-design-studio.md`). Depends on K08. Today: the Design app (`src/apps/design/`) covers business
requirements, solution architecture and stories (Phase 16c).

- [ ] K09.1 Design work item overview with intake checklist and open questions (`D-WorkItem.html`).
- [ ] K09.2 Business requirements (`D-BusinessReq.html`), solution architecture (`D-SolutionArch.html`), system design
      (`D-SystemDesign.html`), technical requirements (`D-TechReqs.html`).
- [ ] K09.3 Contracts as OpenAPI and AsyncAPI, with a contract viewer (`D-Contracts.html`).
- [ ] K09.4 ADRs with status, and the rule that a gate is blocked until its ADR is accepted (`D-ADRs.html`).
- [ ] K09.5 Quality and threats (NFRs, threat model handed to Security, K12) (`D-SolutionArch.html` and `S-ThreatModels.html`).
- [ ] K09.6 Architecture landscape and the design-package gate.

**Test script.** Accept the ADR a design is blocked on: its gate becomes approvable. Send back a design with a reason:
the reason appears in the design's thread.

### K10. Build Studio, the line and the sandboxes (spec `kraal-10-build-studio`) · XL

Goal: technical designs, the line (task board), tasks, pull requests with evidence and diff, testing, defects, and
Sandbox Runners for agent code (brief §9.5; `kraal-build-studio.md`). Depends on K09 and K06. Today: the Factory app
(`src/apps/factory/`) runs coding stations, pull requests and tests (Phases 7, 16d, 16e).

- [ ] K10.1 Technical designs (`B-TechDesigns.html`), tasks (`B-Tasks.html`), the line (`<kr-kanban>`, empty columns fold to
      a 42 px strip).
- [ ] K10.2 Run detail with station stepper and cost (`RunDetail.html`).
- [ ] K10.3 Pull requests with evidence pack, diff viewer, AI and security review and live preview link (`B-PR.html`,
      `B-PullRequests.html`, `B-PRBlocked.html`). Only people merge.
- [ ] K10.4 Testing and defects (`B-Testing.html`, `B-Defects.html`).
- [ ] K10.5 Sandbox Runners: one container per run, no network or secrets unless policy grants them (ADR per D9).
- [ ] K10.6 Build-package gate with traceability to design and stories.
- [ ] K10.7 Conflicts (`C-Conflicts.html`) and audit (`C-Audit.html`) screens belong here or in Platform (decide in spec).

**Test script.** An agent run hands a task to a sandbox: no network egress unless granted, and the run's cost shows on
its card. A PR with a Critical finding has its build gate blocked with the reason on screen.

### K11. Ops Studio (spec `kraal-11-ops-studio`) · XL

Goal: platform and infrastructure as code, pipelines and environments, releases and go-live with rollback, operations,
incidents, feedback routed back (brief §9.6; `kraal-ops-studio.md`). Depends on K10. Today: Infrastructure
(`src/apps/infrastructure/`) and Operations (`src/apps/operations/`) exist (Phases 9a, 22, 23).

- [ ] K11.1 Platform and infrastructure as code with plan diff (`O-Platform.html`).
- [ ] K11.2 Pipelines and environments (preview per pull request, destroyed on merge).
- [ ] K11.3 Releases and go-live: canary, live health, automatic rollback state (`O-Releases.html`, `GateGoLive.html`).
- [ ] K11.4 Operations: SLOs, error budgets, alerts (`O-Operations.html`).
- [ ] K11.5 Incidents: evidence, likely causes, runbook step approved by the commander (`O-Incidents.html`).
- [ ] K11.6 Feedback routed to Build defects and to Product ideas (`O-Feedback.html`).
- [ ] K11.7 Go-live gate with two approvers, one of them the assigned approver (K05.8).

**Test script.** An incident's runbook step needs the commander's approval before it runs. A failed canary rolls back and
says so on the release.

### K12. Security capability (spec `kraal-12-security-capability`) · XL

Goal: independent security with its own teammates, memory and human lead; code auditing and an ethical hacking team in
white, gray and black box modes under scope files (`kraal-security-and-gaps.md`, Security capability; brief §9.7). Rank 1
of the first release. Depends on K04 (restricted channel), K10 (sandboxes and PRs) and D9, D11. Today: the Security app
(`src/apps/security/`) has repos, scanners (a mock scanner), services and seed data (Phase 19). There are no scope files
and no ethical-hacking modes.

- [ ] K12.1 Security Lead named person; Security teammates with their own memory, not shared with builders.
- [ ] K12.2 Own threat model built from code and the running system; reads the Architecture and Design package afterwards
      and reports gaps as findings (`S-ThreatModels.html`).
- [ ] K12.3 Scope file per product: exact hosts, environments and accounts, approved by the Security Lead and the
      product's approver (`S-ScopeFiles.html`). Anything not listed is out of bounds.
- [ ] K12.4 Code auditing: every change reviewed, scheduled full audits (STRIDE, OWASP Top 10, OWASP LLM Top 10, npm supply
      chain: typosquatting, install scripts, broad ranges, new packages).
- [ ] K12.5 Ethical hacking: white box, gray box and black box, each with its knowledge limits and its run times (table in
      `kraal-security-and-gaps.md`).
- [ ] K12.6 Proof before report: exploit proofs run in attack sandboxes with egress only to in-scope hosts; minimal proof,
      no real data taken.
- [ ] K12.7 Findings rated Critical to Low, deduplicated, with states Triaged, Accepted risk, Fixed, Rejected
      (`S-Findings.html`).
- [ ] K12.8 Gates: Critical blocks merge and go-live; High needs the approver's accepted risk with an expiry
      (`S-Overview.html`).
- [ ] K12.9 Retest: a finding closes only when Security retests the fix (`S-Engagements.html`).
- [ ] K12.10 Kill switch and full audit trail for every test action.
- [ ] K12.11 Different model or provider for Security teammates where possible.

**Test script.** Run a black-box test against a host not in the scope file: refused. A Critical finding blocks the build
gate. The fix is retested by Security, not the builder, before the finding closes.

### K13. Factory Improvement loop (spec `kraal-13-improvement-loop`) · L

Goal: rubric scorers grade sampled runs and an improvement agent proposes skill and setting changes as reviewable change
requests (`kraal-security-and-gaps.md`, ranks 2 and 9). Rank 2 of the first release. Depends on K12 (for the first
tested capability), K04 (skills and memory) and K14 (verify signals). Today: no scorers, no proposals, no evidence trail;
there is a code benchmark in the Factory.

- [ ] K13.1 Sample about 25% of runs for rubric scoring: code quality, efficiency, verbosity, task and procedure compliance.
- [ ] K13.2 Batch failures every few hours; root causes found in run traces.
- [ ] K13.3 Proposals as markdown change requests to a teammate's skill or settings, with evidence, approved by that
      teammate's human owner (never by the teammate).
- [ ] K13.4 Approval outcomes at every gate feed the scorer as a signal.
- [ ] K13.5 Proposals appear on the Teammates screen and in the approvals inbox (`T-Roster.html`, `T-Profile.html`).

**Test script.** A run with a failing test is sampled; a proposal appears with its trace; approving it changes the skill
file and nothing else.

### K14. Verify and repair before human review (spec `kraal-14-verify-and-repair`) · M

Goal: a critic scores likely success and sends work back below a threshold; self-review before a person; a post-PR CI
watch that cannot weaken tests (`kraal-security-and-gaps.md`, rank 3). Rank 3. Depends on K10. Today: a repair station
exists in the Factory.

- [ ] K14.1 Critic scores each run; below threshold (0.6 as proposed) sends the work back, up to 3 tries.
- [ ] K14.2 Self-review with the code reviewer before a person sees a PR.
- [ ] K14.3 Post-PR CI watch makes bounded fixes; it is forbidden from weakening or deleting tests.
- [ ] K14.4 Repairs are visible on the run stepper as a station with its own cost.

**Test script.** A run that fails its own tests is repaired up to 3 times, then escalated with a reason. A repair that deletes
a test is refused.

### K15. Live previews and agent-driven app QA (spec `kraal-15-previews-and-qa`) · L

Goal: each change gets an ephemeral environment with a preview link; approvers at the Build gate click the preview; app QA
runs on it (rank 4). Depends on K11 (environments) and K14. Today: previews per pull request exist in Infrastructure
(Phase 21).

- [ ] K15.1 Preview per pull request from Infrastructure, destroyed on merge.
- [ ] K15.2 Build gate shows the live preview link beside the evidence pack.
- [ ] K15.3 Agent-driven QA on the preview with user-facing checks; results attached as evidence.
- [ ] K15.4 UX prototypes can be checked against the running app.

**Test script.** Open a PR's preview from the build gate; a QA run attaches its results; the preview is gone after merge.

### K16. Autonomy, shadow mode and the risk analyzer (spec `kraal-16-autonomy-and-risk`) · M

Goal: shadow mode (ranks 5) and the per-action risk analyzer (rank 6). Depends on K14 and K03. Today: permissions and
autonomy levels L0 to L3 (`src/apps/factory/src/services/humans/autonomy.js`).

- [ ] K16.1 Shadow mode: an automated approver posts verdicts without approving; once verdicts match people's for a set
      period, the gate owner can promote it.
- [ ] K16.2 Every tool call rated Low, Medium, High or Unknown by deterministic rules plus an LLM; High and Unknown wait for
      confirmation.
- [ ] K16.3 Ratings and confirmations recorded in the audit log.

**Test script.** A High-rated tool call waits; a shadow approver's verdict is posted but the gate stays open.

### K17. Migration and cutover (spec `kraal-17-migration-and-cutover`) · L

Goal: move existing data and names to the Kraal layout, retire what D3 retires, and prove the file store at realistic
volume (architecture question on scale). Depends on K02 to K16 as they land. Today: `data/` is NooblyJS's store.

- [ ] K17.1 Rename user-visible strings (K01.1); rename identifiers and package folders per D2.
- [ ] K17.2 Migrate `data/` to the Kraal folder layout with a verified copy (`npm run backup` and `restore` as the safety net).
- [ ] K17.3 Retire the clients decided in D3; update `CLAUDE.md`, `tech.md`, `structure.md` and `product.md` in the same change.
- [ ] K17.4 Performance at 10 times the seed volume (`npm run perf`) with the index; target 1 second for key lists.
- [ ] K17.5 Compliance items from D9 (audit retention, SOC 2 or ISO 27001 controls, licence checks on generated code).

**Test script.** Backup, migrate into an empty folder, restore, and compare every record's revision. `npm run perf` meets the
target.

### K18. Later features, ranks 7 to 12 (spec `kraal-18-later-features`) · L, not scheduled

Goal: the six features that come after the first release, each to be taken only when the owner schedules it. Not started.

- [ ] K18.1 Blueprints as versioned config for stages, gates, transitions and teammate assignments (rank 7).
- [ ] K18.2 Parallel worktrees with adaptive replanning: split, re-scope or replan the task graph on failure (rank 8).
- [ ] K18.3 Benchmarks of models, skills and settings on the team's own past tasks before switching a model (rank 9).
- [ ] K18.4 Generated codebase wiki per repo with a question box, feeding the Senior Engineer teammates (rank 10).
- [ ] K18.5 Outside agents as workers (Claude Code, Codex) keeping our memory, skills and gates (rank 11).
- [ ] K18.6 Repository agent-readiness score on tests, build scripts and docs (rank 12).

**Test script.** Set when scheduled; each item's spec defines it.

---

## Part 2: what is already built and stays

These pieces of today's code match the target and are kept, not rebuilt:

- The files-only store under `data/`, with no database (APP-1), and the lifecycle engine in `src/lifecycle/`.
- The Teams bot (`src/teams/`, `apps/msteams/`) if D3 keeps it.
- Jira and Bitbucket reads (`src/services/devtools/`) and the write gate (`writes.js`, tech.md §8a).
- The Security, Infrastructure and Operations apps, with their refusals and approvals (Phases 19, 21, 22, 23).
- The public ideas portal (`/product/f/<token>`, Phase 25a), as D8 decides.
- The model boundary: models only through the AI module (`nooblyjs-core/ai`) and Platform's `checkAgentWork()`.

## Part 3: what is retired by the Kraal design

Retired only when D3 and K17 are done, never before:

- The Electron window (`apps/electron/`), if D3 drops it.
- The web portal as a client for teams, if D3 retires it (it may stay for Admin).
- Local sign-in outside development (K03.7).
- L3 auto-merge (K05.6).
- The GitHub-only forge, if D5 and K06.7 replace it (GitHub kept only if wanted).

## Part 4: the open work the owner has not yet scheduled

- The phases in `roadmap.md` that are still open (Phase 12 tenant run, Phase 13 pilot, Phases 27 and 29 to 34) continue
  under their own tracker, `fixes-roadmap.md`. This file does not replace them.
- Architecture question 5 (compliance) and question 4 (semantic search) are D9 and wait for the owner.

---

## Specs: where each phase is built

| Phase | Spec folder | Status |
| --- | --- | --- |
| K01 | `.claude/specs/kraal-01-brand-and-components/` | [x] spec written 2026-12-05 |
| K02 | `.claude/specs/kraal-02-api-and-store/` | [x] spec written 2026-12-05 |
| K03 | `.claude/specs/kraal-03-identity-and-access/` | [x] spec written 2026-12-05 |
| K04 | `.claude/specs/kraal-04-commons-and-teammates/` | [x] spec written 2026-12-05 |
| K05 | `.claude/specs/kraal-05-approvals-and-gates/` | [x] spec written 2026-12-05 |
| K06 | `.claude/specs/kraal-06-integration-services/` | [x] spec written 2026-12-05 |
| K07 | `.claude/specs/kraal-07-clients/` | [x] spec written 2026-12-05 |
| K08 | `.claude/specs/kraal-08-product-studio/` | [x] spec written 2026-12-05 |
| K09 | `.claude/specs/kraal-09-design-studio/` | [x] spec written 2026-12-05 |
| K10 | `.claude/specs/kraal-10-build-studio/` | [x] spec written 2026-12-05 |
| K11 | `.claude/specs/kraal-11-ops-studio/` | [x] spec written 2026-12-05 |
| K12 | `.claude/specs/kraal-12-security-capability/` | [x] spec written 2026-12-05 |
| K13 | `.claude/specs/kraal-13-improvement-loop/` | [x] spec written 2026-12-05 |
| K14 | `.claude/specs/kraal-14-verify-and-repair/` | [x] spec written 2026-12-05 |
| K15 | `.claude/specs/kraal-15-previews-and-qa/` | [x] spec written 2026-12-05 |
| K16 | `.claude/specs/kraal-16-autonomy-and-risk/` | [x] spec written 2026-12-05 |
| K17 | `.claude/specs/kraal-17-migration-and-cutover/` | [x] spec written 2026-12-05 |
| K18 | `.claude/specs/kraal-18-later-features/` | [x] spec written 2026-12-05 |

Each spec folder holds `requirements.md`, `design.md` and `tasks.md`, as the other phases do. Status is ticked here by the
owner when its test script passes and the owner has reviewed it (`[v]`).

## Change log

- **2026-12-05.** Created. Read the Kraal steering docs and the design brief, checked the code against them, and recorded
  125 deleted tracked files in the working tree (D1). No code was changed.
