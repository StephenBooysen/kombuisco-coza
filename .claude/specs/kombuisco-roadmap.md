---
type: Roadmap
title: 'KombuisCo: the build against the target design, trackable roadmap'
description: Every piece of work that moves the build from today's NooblyJS code to the KombuisCo target design in .claude/steering/kombuisco-*.md and .claude/steering/design/, in order, each with a spec in .claude/specs/.
tags: [kombuisco, specs, roadmap]
---

# KombuisCo: the build against the target design, trackable roadmap

> **Created 2026-12-05.** This is **the one roadmap** for KombuisCo: it turns the old roadmap's Phase 35 ("Align the build
> with the KombuisCo target design") into numbered work, each with a spec (requirements → design → tasks) in
> `.claude/specs/kombuisco-NN-<name>/`. The old `roadmap.md` was removed under D1; this file replaces it.
>
> **Sources.** Target design: `.claude/steering/kombuisco-architecture.md` (A1 to A8), `kombuisco-application-architecture.md`
> (APP-1 to APP-6 and the conflicts table), the five studio docs, `kombuisco-teammates.md`, `kombuisco-security-and-gaps.md`
> (the ranked features and the Security capability), `kombuisco-ui-brief.md`, and the UI design brief with its 65 reference
> screens in `.claude/steering/design/` (`KOMBUISCO-DESIGN-BRIEF.md`, `screens/`, `styles/`, `brand/`). Where the brief and a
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

Answered by the owner on 2026-12-05. Each decision is recorded here and in the spec it changes. Open: the rest of D9,
and the Security Lead in D11.

- [x] **D1. Restore the deleted files? Decided: no, we are starting again.** The 125 tracked files that were missing
      from the working tree stay out. The old steering docs (`roadmap.md`, `product.md`, `tech.md`, `structure.md`, `stack.md`,
      `factory-product.md`, `design.md`, `nooblyjs-ai-shared-rules.md`) are not restored; the `kombuisco-*.md` docs and the design
      folder are the source. Follow-up done 2026-12-05: `CLAUDE.md`, the apps' `CLAUDE.md` files and the doc tooling point at
      the new documents; the shared rules are `.claude/steering/kombuisco-shared-rules.md` (copied into each app as `kombuisco.md`).
- [x] **D2. Names. Decided: everything becomes KombuisCo,** including package folders and identifiers (`nooblyjs-ai-*`). The
      component prefix is `kr-`. **What people see is renamed now** (CHG-001, 2026-12-05, after the owner asked why the app
      still said NooblyJS); code identifiers (`nooblyjs-ai-*`, `NOOBLY_*`, cookies, folders) wait for K17, one change.
- [x] **D3. Clients. Decided:** the web portal is kept for Admin only; the Electron window is removed; the Microsoft Teams
      app and bot are removed. The Chrome/Edge extension and the VS Code extension stay (APP-3). Assumed: "App" in the answer
      means the Teams app. Confirm.
- [x] **D4. Sign-in. Decided: Google first, local sign-in at first, Entra later.** Assumed: local sign-in stays alongside
      Google until the owner decides to remove it. Confirm.
- [x] **D5. Sync scope. Decided:** Jira and Target Process sync are out of the first build (moved to Part 4). The only sync
      is with git, and only for code changes the factory makes. Everything else is written to the local folder. Assumed:
      the git remote for code is Bitbucket.
- [x] **D6. Folder. Decided: local disk.** Direct edits to the folder are allowed, and the watcher treats them as changes
      with no revision check.
- [x] **D7. Live updates. Decided: server-sent events** (owner, 2026-12-05). `GET /v1/events` (K02-2); socket.io is not
      used by the KombuisCo API.
- [x] **D8. Ideas portal. Decided: public, no sign-in.**
- [~] **D9. Stack and sandboxes. Partly decided.** **Decided 2026-12-06: the models come from the `nooblyjs-core` AI service; its credentials are configured there and selected in the AI teams settings.** (CHG-006, 2026-12-07: `app.js` registers it from `AI_PROVIDER`; `claude-code`, the local Claude Code CLI, serves the teammates in development.)  Sandboxes are micro-VMs, as Heroku runs its apps, provided by
      `nooblyjs-accl-infrastructure` (`/home/stephen/Code/nooblyjs-accl/nooblyjs-accl-infrastructure`). Node.js only for now;
      Docker later. **Still open:** data residency, semantic search, compliance and audit retention.
- [x] **D10. Autonomy. Decided: people merge.** Teammates never merge; L3 auto-merge is removed (K05.6).
- [~] **D11. Security. Partly decided.** Decided: Critical findings block merge and go-live; a High risk accepted by the
      approver is permanent (no expiry). **Decided 2026-12-06: the Security Lead is Jeff Jefferson** (a person, not a role): Security Lead and Approver in `settings/access.yaml` (id `jeff-jefferson`), with his person record in the seed (sign-in by email). **Still open:** none of D11 beyond the Security capability itself.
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
  K02 --> K06[K06 Git sync for code]
  K05 --> K06
  K01 --> K07[K07 Clients: Chrome and VS Code]
  K02 --> K07
  K05 --> K08[K08 Product studio]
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

### K01. Brand, tokens and the component library (spec `kombuisco-01-brand-and-components`) · L

Goal: the KombuisCo look and the shared web components of brief §3 to §7, built before any screen. Brief build order steps 1 and 2.
D2 and D3 are decided. **Built 2026-12-05, verified by the owner 2026-12-06** (`.claude/phases/kombuisco-01-summary.md`, ADR-002): 29 `kr-`
elements in `public/kombuisco/`, the gallery at `/dev/kombuisco`. The NooblyJS frame itself (`nooblyjs-core/public/ui/`) is not yet branded.

- [~] K01.1 Brand: logo, mark, wordmark and favicon set from `design/brand/` in the frame, tab titles `KombuisCo · <screen>`,
      sign-in screen. No emoji in UI or content. Assets and `<kr-mark>` done; the frame, titles and sign-in screen are
      drawn by `nooblyjs-core` and wait for the owner's choice (K01 tasks, Open).
- [x] K01.2 Fonts bundled with the app (Bricolage Grotesque 700/800, Figtree 400/500/600/700, JetBrains Mono 400/500).
- [x] K01.3 Design tokens `--kr-*` (D2): light, dark, compact density; `prefers-color-scheme` and
      `data-theme` switching; VS Code theme mapping.
- [x] K01.4 Core components of brief §7: `status-pill`, `severity-badge`, `model-badge`, `teammate-chip`, `human-chip`,
      `avatar-stack`, `vote`, `record-card`, `run-card`, `run-stepper`, `flow-breadcrumb`, `approval-gate`,
      `readiness-checks`, `evidence-pack`, `trace-chain`, `commons-post`, `cost-meter`, `sync-badge`, `diff-viewer`,
      `properties`, `markdown-editor`, `list-toolbar`, `data-table`, `kanban`, `state`, `budget-card`, `kill-switch`.
- [x] K01.5 Accessibility: WCAG 2.2 AA, 2 px focus ring, 24 px targets (44 px primary), reduced motion stops pulse and
      shimmer, status is word plus icon.
- [~] K01.6 Responsive: container queries; side panel 360–420 px, full tab 1280 px and up, below 860 px the rail hides.
      Container queries and both widths done; the rail belongs to the KombuisCo app shell, which no phase holds yet.
- [x] K01.7 `/dev/kombuisco` renders every component in the state list of `design/screens/Components.html` (`/dev/styleguide`
      keeps the NooblyJS kit until K17).
- [x] K01.8 Remove "Warehouse OS" and other sample-data strings from the frame, or keep them only in the seed.

**Test script.** Open `/dev/kombuisco` in light and dark, compact and comfortable; every component shows every state in
`Components.html`. Run axe on the gallery: no violations. Resize to 380 px and 1280 px: layout holds.

### K02. Factory API contract and the files store (spec `kombuisco-02-api-and-store`) · XL

Goal: the API is the product (APP-2): OpenAPI 3.1 for every route, revisions on every record, and the files store of
APP-1 with an in-memory index. Depends on K01 only for the styleguide. Today: Express routes serve the frame; no OpenAPI
for the platform; `chokidar` is a dependency but no watcher reads `data/`; ETag and If-Match exist in the Product and Infrastructure apps and the devtools client, not as one rule for every record.
**Built 2026-12-05, verified by the owner 2026-12-06** (`.claude/phases/kombuisco-02-summary.md`; decisions K02-1 to K02-12 in the spec's
design): `src/kombuisco/` (store library, index, watcher, runs, the `/v1` handler and `openapi.yaml`), mounted at `/v1` by the
host over `data/kombuisco/`. D7 confirmed as server-sent events; the owner accepted decisions K02-1 to K02-12 (2026-12-05).

- [x] K02.1 OpenAPI 3.1 contract for `/v1` written first, covering `/products`, `/work-items`, `/artifacts`, `/approvals`,
      `/handovers`, `/teammates`, `/runs`, `/commons/channels`, `/posts`, `/settings`.
- [x] K02.2 RFC 9457 problem details for every error.
- [x] K02.3 Every record returned as front matter plus body, with `ETag` = revision; `PATCH` requires `If-Match`; a stale
      revision returns 409 with the current record.
- [x] K02.4 Atomic writes (temporary file, then rename) and lock files for multi-file changes; shared store library for
      the core and the integration services.
- [x] K02.5 In-memory index built at start-up, kept current by a file watcher; the index is never the source of truth.
- [x] K02.6 Keyword search (BM25) over the index.
- [x] K02.7 Append-only daily event log under `events/`, and `GET /v1/events` as server-sent events filtered by product,
      work item or channel (per D7).
- [x] K02.8 Agent runs as one markdown file each, resumable after a crash.
- [x] K02.9 Folder layout of `kombuisco-application-architecture.md` (`settings/`, `products/`, `commons/`, `teammates/`,
      `runs/`, `events/`, `integrations/`), with `.yaml` for settings and `.md` for records.
- [x] K02.10 A contract test: every route in the OpenAPI file exists, and every route answers with the documented shape.

**Test script.** `PATCH` a story with a stale `If-Match`: 409 with the current record. Edit a markdown file by hand: the
index picks it up within a second. Delete the index: it is rebuilt from the files with no loss.

### K03. Identity and access (spec `kombuisco-03-identity-and-access`) · M

Goal: Google or Entra sign-in (APP-4), the access roles in `settings/access.yaml`, service identities for teammates and
integration services. Depends on K02. Today: Entra (`src/services/entra.js`), Google (`passport-google-oauth20`) and
local sign-in (`passport-local`) all exist, with roles that differ from the KombuisCo set.
**Built 2026-12-06, verified by the owner 2026-12-06** (`.claude/phases/kombuisco-03-summary.md`; decisions K03-1 to K03-13 in the spec's
design): `src/kombuisco/identity/` and the `/v1/auth` routes. People sign in with Google, Entra ID or (while allowed) a local
account for a 15-minute factory token and a rotating refresh token; roles come from `access.yaml` for tokens and for the
web portal's session alike; teammates and services have their own identities and can never approve or administer.

- [x] K03.1 Standard edition: Google OAuth 2.0 with OpenID Connect, allowed Workspace domains from `settings/auth.yaml`
      (the `hd` claim).
- [x] K03.2 Corporate edition: Entra ID OpenID Connect, one tenant, access through Entra groups or app roles.
- [x] K03.3 Authorisation code flow with PKCE; `POST /v1/auth/session` validates the ID token and issues a short-lived
      factory token carrying the person's roles.
- [x] K03.4 Roles from `access.yaml`: Product Owner, Architect, Engineer, Tester, DevOps, Approver, Security Lead, Admin.
- [x] K03.5 Teammates and integration services get their own service identities with scoped, short-lived credentials;
      a teammate can never hold Approver or Admin (rule in `kombuisco-application-architecture.md`).
- [x] K03.6 Secrets referenced by name only; values come from the Secrets Vault or environment variables.
- [x] K03.7 Local sign-in kept at first, alongside Google (D4); its removal is a later decision.

**Test script.** A person outside the allowed domain is refused. A teammate token asked to approve a gate is refused and
the refusal is in the audit log.

### K04. Commons and the teammate registry (spec `kombuisco-04-commons-and-teammates`) · XL

Goal: the Commons message board (`kombuisco-teammates.md`) and teammates as versioned YAML definitions with file memory.
Depends on K02 and K03. Today: `src/services/chat.js` is team chat, not the Commons; `nooblyjs-ai-teammate` has
teammates, skills and runs; there is no Commons.

- [x] K04.1 Channels: one per work item (`commons/channels/epic-EP-042/…`), per studio, and a restricted channel for
      Security findings until fixed.
- [~] K04.2 Post types with icon and colour: working-on, question, advice, proposal, decision, blocker, handover. *Built: the seven types in the data; the icons and colours are on the screens, not yet built.*
- [x] K04.3 Threads and replies; a send-back must carry a reason, posted to the record's thread.
- [x] K04.4 Attention rules: a post notifies only the people or teammates named; AI reply budget per thread (e.g. 2 of 6).
- [~] K04.5 Teammate registry: `settings/teammates/<id>.yaml` with role, instructions, allowed tools, model tier, context
      recipe, budget and evaluation suite; `stage` of draft, onboarding, evaluation, active, paused, retired. *Built: stages, owner and evaluation rules, and the fields; `instructions` and the evaluation suite are accepted but not checked.*
- [x] K04.6 Memory as one markdown file per note under `teammates/<id>/memory/`.
- [~] K04.7 Skills as `SKILL.md` files; repo-specific rules override shared method but never core safety rules. *Built: the parser and the core rules (tested); no skills folder or route yet.*
- [x] K04.8 The sixteen starting agents of `kombuisco-architecture.md` (four per studio), mapped to the teammates the brief
      names (Ada, Juno, Rafa, Mira, Bo, Tess, Otto, Sable, Kit, Pia, Lindiwe's coding teammate Bo, and the rest).
- [~] K04.9 Hire flow (template, configure, evaluate, activate) on the Teammates screens (`T-Hire.html`). *Built: the API and its recorded steps; the screen is not built.*

**Test script.** Post a question from a teammate in an epic's channel: a person's reply is threaded under it. A teammate in
`draft` cannot post to a live channel.

### K05. Approvals, gates and assigned approvers (spec `kombuisco-05-approvals-and-gates`) · L

Goal: four gates (product-package, design-package, build-package, go-live), each approved by the approver named on the
work item; people merge, never teammates. Depends on K03 and K04. Today: approvals come from roles (per the Phase 35
notes) and L3 auto-merges.

- [x] K05.1 Approvers named per work item in its front matter; each must hold the Approver role. *Built: approvers must hold Approver; work items inherit their epic's approvers; assigned_approver checked. Top-level items without an epic still have none.*
- [x] K05.2 Gate record `gates/PP-042.md` with checks (must-pass flag), votes, route and target hours (data shape in
      `KOMBUISCO-DESIGN-BRIEF.md` §11).
- [x] K05.3 Four gates as `<kr-approval-gate>` with states review, send-back, approved, sent-back, blocked (Approve
      disabled with a reason: "Can't approve until ADR-020 is accepted"). *Built: the states and the reasons in the API (`state`, `blocked_by`); the component is wired to them in the clients (K07, 2026-12-07): the side panel's compact gate, the extension's approvals page and the VS Code approvals webview, through `apps/kombuisco-client/views.js`.*
- [x] K05.4 Delegate while away, recorded and visible in the audit log. *Built: delegation records; the vote names the delegator and the delegate.*
- [x] K05.5 Teammates never merge and never approve; the Merge button does not exist for them. *Built: teammates are refused at the approve permission, audited. No Merge button exists in the API; the screens are not built.*
- [x] K05.6 Remove L3 auto-merge (per D10). *Built: the factory's L3 no longer auto-merges (src/apps/factory, tests updated).*
- [~] K05.7 Approvals inbox (`Approvals.html`) with studio filters, saved views and Board or List. *Built: the inbox API (mine, over target, oldest first, wait, blocked, votes), and the inbox screen in the Chrome extension's approvals page (K07: waiting for you, waiting for others, approved lately). Studio filters, saved views and the Board view are not built.*
- [x] K05.8 Go-live gate: two approvers, one of them the item's assigned approver (today's `deploy` rule). *Built: go-live needs two distinct approvers, the assigned one among them.*

**Test script.** An item with an unaccepted ADR shows Approve disabled with its reason. A send-back without a reason is
refused. An agent asks to merge: refused, and the refusal is in the audit log.

### K06. Git sync for code (spec `kombuisco-06-integration-services`) · M

> **Deferred by the owner, 2026-12-06.** The focus is the local folder; the git sync is picked up later. Nothing in K07 to K18 depends on it being done first except K10 (sandboxes and pull requests), which will need it then.

Goal: the factory keeps its records in the local folder. Git is the only master system it syncs with, and only for code
changes the factory makes. Everything else is a write to the folder (D5). Jira and Target Process sync are in Part 4.
Depends on K02. Today: the Bitbucket and Jira integration runs in-process (`src/services/devtools/`); the forge adapter is
GitHub (`src/apps/factory/src/services/forge/`).

- [ ] K06.1 A git service, its own process: commits factory code changes to a branch, pushes them, and reads the pushed state
      back into the folder. The core keeps working when it is down.
- [ ] K06.2 Links file `integrations/git/links.md`: factory record to branch and commit.
- [ ] K06.3 Changes queued while the service is down push once each.
- [ ] K06.4 Bitbucket as the git remote for pull requests, reviews and builds; a Bitbucket forge adapter beside the GitHub one
      (GitHub kept only if wanted).
- [ ] K06.5 Every outbound write to Bitbucket stays behind the write gate (`DEVTOOLS_WRITES`, Owner switch, write token). Tests
      never write (`test/fixtures/atlassian.js`).
- [ ] K06.6 A record with a pushed branch shows a sync badge (`<kr-sync-badge>`) with the branch name and "pushed Xm ago".

**Test script.** A factory code change is pushed: one branch with one commit appears on Bitbucket. Stop the git service, make a
change, start it again: the change is pushed once.

### K07. Clients: Chrome extension and VS Code extension (spec `kombuisco-07-clients`) · XL

Goal: the two clients of APP-3, both thin, both on the same components. Depends on K01 and K02, and on K05 for the gates
in the side panel. Today: `apps/edge` is a Manifest V3 side panel for Edge with a Jira reader, named NooblyJS; there is
no VS Code extension; `apps/electron` and `apps/msteams` exist and are removed (D3, K17).

- [x] K07.1 Chrome extension (one MV3 build for Chrome and Edge), renamed from `apps/edge`, side panel as the main surface. *Built 2026-12-06 in `apps/chrome-extension/`; 2026-12-07 the 44 px header (mark, KombuisCo, search, Needs you, full tab, avatar). Tested in Playwright's Chromium against a real factory core (`npm run test:chrome`, 27 checks); not yet loaded in Edge.*
- [x] K07.2 Context awareness: on a Jira issue, a Bitbucket pull request or a Target Process card, the side panel shows
      the linked factory record, its approvals, its Commons thread and teammate activity. *Built 2026-12-07: `GET /v1/work-items?external=<key>` (a work item's `external` list and its `pull_request.key`); the page reader sends only the key; with none linked the panel offers to link one (a PATCH adding the key).*
- [x] K07.3 Extension pages for roadmap, approvals inbox, Commons and teammate management. *Built 2026-12-07: `pages/app.html` (roadmap board by studio, the inbox with the full gate and its votes, channels with posting, the teammates with pause and resume).*
- [x] K07.4 Notifications for approvals waiting, blockers and replies (`chrome.notifications`). *Built 2026-12-07: the service worker checks every minute (`chrome.alarms`) and when the open panel hears the event stream; `GET /v1/commons/posts?notify=me` is the new route. A notification names the record and the person, never what a post says; the toolbar badge counts what needs you.*
- [x] K07.5 Side panel screens: For you, approval gate (compact), record card and Needs you counter (`SidePanelForYou.html`,
      `SidePanelGate.html`, `SP-Approvals.html`, `X-Notifications.html`, `X-SignIn.html`). *Built: For you with the compact `<kr-approval-gate>` (Approve and Send back through the API), the record card, the Needs you counter, notifications and the sign-in link.*
- [x] K07.6 VS Code extension: tree views (my work items, tasks, pull requests waiting, teammates, Commons channels),
      commands (pick up a task, hand to a coding teammate, take back, open the technical design, post to the Commons),
      webviews for run detail and approvals (`VS-Code.html`, `VS-Webview.html`, `VS-Markdown.html`). *Built 2026-12-07: the KombuisCo view in its own activity-bar container (Waiting for me, My tasks, My work, Pull requests to review, Work items, Products, Teammates, Runs, Commons), the five commands on the tree's context menu, and the two webviews from the K01 components. Sign-in through K03 (local accounts) with the refresh token in SecretStorage. Not yet run in VS Code's Extension Development Host.*
- [x] K07.7 Status bar item (16 px, one colour) and activity-bar icon (`kombuisco-mark-mono.svg`). *Built 2026-12-07: the activity bar uses the SVG; the status bar shows `$(kombuisco-mark)` and the count waiting, from a one-glyph font built from the mark (`scripts/make-vscode-icon-font.js`), since VS Code's status bar draws only font glyphs.*
- [x] K07.8 Virtual file system: factory records open as markdown in the editor, saved through the API with its revision check. *Built 2026-12-06 in `apps/vscode/` (the `kombuisco:` file system) over `apps/kombuisco-client/vfs.js`; not yet run inside VS Code.*
- [x] K07.9 Both clients use only the OpenAPI contract (K02.1); no private routes. *Built: the records client calls only `/v1`, and a test checks every route against the contract.*

**Test script.** Open a Jira issue with a linked story in Edge: the side panel shows the story's gate. Open a story from the
VS Code tree, edit its body, save: a stale revision is caught and offered a merge.

### K08. Product Studio (spec `kombuisco-08-product-studio`) · XL

Goal: Strategy, Feedback, Ideas, Prioritisation, Roadmap, Releases, Epics and specs, UX, with the product package gate
(brief §9.3; `kombuisco-product-studio.md`, `kombuisco-product-studio-ux.md`). Depends on K05 and K06. Today: the Product app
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

### K09. Design Studio (spec `kombuisco-09-design-studio`) · XL

Goal: design work items, business requirements, solution architecture, system design, contracts, ADRs, quality and threats
(brief §9.4; `kombuisco-design-studio.md`). Depends on K08. Today: the Design app (`src/apps/design/`) covers business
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

### K10. Build Studio, the line and the sandboxes (spec `kombuisco-10-build-studio`) · XL

Goal: technical designs, the line (task board), tasks, pull requests with evidence and diff, testing, defects, and
Sandbox Runners for agent code (brief §9.5; `kombuisco-build-studio.md`). Depends on K09 and K06. Today: the Factory app
(`src/apps/factory/`) runs coding stations, pull requests and tests (Phases 7, 16d, 16e).

- [ ] K10.1 Technical designs (`B-TechDesigns.html`), tasks (`B-Tasks.html`), the line (`<kr-kanban>`, empty columns fold to
      a 42 px strip).
- [ ] K10.2 Run detail with station stepper and cost (`RunDetail.html`).
- [ ] K10.3 Pull requests with evidence pack, diff viewer, AI and security review and live preview link (`B-PR.html`,
      `B-PullRequests.html`, `B-PRBlocked.html`). Only people merge.
- [ ] K10.4 Testing and defects (`B-Testing.html`, `B-Defects.html`).
- [ ] K10.5 Sandbox Runners: one micro-VM per run, provided by `nooblyjs-accl-infrastructure` (Node.js only for now, Docker later), no network or secrets unless policy grants them (D9).
- [ ] K10.6 Build-package gate with traceability to design and stories.
- [ ] K10.7 Conflicts (`C-Conflicts.html`) and audit (`C-Audit.html`) screens belong here or in Platform (decide in spec).

**Test script.** An agent run hands a task to a sandbox: no network egress unless granted, and the run's cost shows on
its card. A PR with a Critical finding has its build gate blocked with the reason on screen.

### K11. Ops Studio (spec `kombuisco-11-ops-studio`) · XL

Goal: platform and infrastructure as code, pipelines and environments, releases and go-live with rollback, operations,
incidents, feedback routed back (brief §9.6; `kombuisco-ops-studio.md`). Depends on K10. Today: Infrastructure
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

### K12. Security capability (spec `kombuisco-12-security-capability`) · XL

Goal: independent security with its own teammates, memory and human lead; code auditing and an ethical hacking team in
white, gray and black box modes under scope files (`kombuisco-security-and-gaps.md`, Security capability; brief §9.7). Rank 1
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
      `kombuisco-security-and-gaps.md`).
- [ ] K12.6 Proof before report: exploit proofs run in attack sandboxes with egress only to in-scope hosts; minimal proof,
      no real data taken.
- [ ] K12.7 Findings rated Critical to Low, deduplicated, with states Triaged, Accepted risk, Fixed, Rejected
      (`S-Findings.html`).
- [ ] K12.8 Gates: Critical blocks merge and go-live; High needs the approver's accepted risk, which is permanent (D11)
      (`S-Overview.html`).
- [ ] K12.9 Retest: a finding closes only when Security retests the fix (`S-Engagements.html`).
- [ ] K12.10 Kill switch and full audit trail for every test action.
- [ ] K12.11 Different model or provider for Security teammates where possible.

**Test script.** Run a black-box test against a host not in the scope file: refused. A Critical finding blocks the build
gate. The fix is retested by Security, not the builder, before the finding closes.

### K13. Factory Improvement loop (spec `kombuisco-13-improvement-loop`) · L

Goal: rubric scorers grade sampled runs and an improvement agent proposes skill and setting changes as reviewable change
requests (`kombuisco-security-and-gaps.md`, ranks 2 and 9). Rank 2 of the first release. Depends on K12 (for the first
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

### K14. Verify and repair before human review (spec `kombuisco-14-verify-and-repair`) · M

Goal: a critic scores likely success and sends work back below a threshold; self-review before a person; a post-PR CI
watch that cannot weaken tests (`kombuisco-security-and-gaps.md`, rank 3). Rank 3. Depends on K10. Today: a repair station
exists in the Factory.

- [ ] K14.1 Critic scores each run; below threshold (0.6 as proposed) sends the work back, up to 3 tries.
- [ ] K14.2 Self-review with the code reviewer before a person sees a PR.
- [ ] K14.3 Post-PR CI watch makes bounded fixes; it is forbidden from weakening or deleting tests.
- [ ] K14.4 Repairs are visible on the run stepper as a station with its own cost.

**Test script.** A run that fails its own tests is repaired up to 3 times, then escalated with a reason. A repair that deletes
a test is refused.

### K15. Live previews and agent-driven app QA (spec `kombuisco-15-previews-and-qa`) · L

Goal: each change gets an ephemeral environment with a preview link; approvers at the Build gate click the preview; app QA
runs on it (rank 4). Depends on K11 (environments) and K14. Today: previews per pull request exist in Infrastructure
(Phase 21).

- [ ] K15.1 Preview per pull request from Infrastructure, destroyed on merge.
- [ ] K15.2 Build gate shows the live preview link beside the evidence pack.
- [ ] K15.3 Agent-driven QA on the preview with user-facing checks; results attached as evidence.
- [ ] K15.4 UX prototypes can be checked against the running app.

**Test script.** Open a PR's preview from the build gate; a QA run attaches its results; the preview is gone after merge.

### K16. Autonomy, shadow mode and the risk analyzer (spec `kombuisco-16-autonomy-and-risk`) · M

Goal: shadow mode (ranks 5) and the per-action risk analyzer (rank 6). Depends on K14 and K03. Today: permissions and
autonomy levels L0 to L3 (`src/apps/factory/src/services/humans/autonomy.js`).

- [ ] K16.1 Shadow mode: an automated approver posts verdicts without approving; once verdicts match people's for a set
      period, the gate owner can promote it.
- [ ] K16.2 Every tool call rated Low, Medium, High or Unknown by deterministic rules plus an LLM; High and Unknown wait for
      confirmation.
- [ ] K16.3 Ratings and confirmations recorded in the audit log.

**Test script.** A High-rated tool call waits; a shadow approver's verdict is posted but the gate stays open.

### K17. Migration and cutover (spec `kombuisco-17-migration-and-cutover`) · L

Goal: move existing data and names to the KombuisCo layout, retire what D3 retires, and prove the file store at realistic
volume (architecture question on scale). Depends on K02 to K16 as they land. Today: `data/` is NooblyJS's store.

- [ ] K17.1 Rename user-visible strings (K01.1); rename identifiers and package folders to KombuisCo (D2).
- [ ] K17.2 Migrate `data/` to the KombuisCo folder layout with a verified copy (`npm run backup` and `restore` as the safety net).
- [ ] K17.3 Remove Electron, the Teams app and bot; keep the portal for Admin only (D3); update `CLAUDE.md`, `kombuisco-shared-rules.md` and the `kombuisco-*.md` steering docs in the same change.
- [ ] K17.4 Performance at 10 times the seed volume (`npm run perf`) with the index; target 1 second for key lists.
- [ ] K17.5 Compliance items from D9 (audit retention, SOC 2 or ISO 27001 controls, licence checks on generated code).

**Test script.** Backup, migrate into an empty folder, restore, and compare every record's revision. `npm run perf` meets the
target.

### K18. Later features, ranks 7 to 12 (spec `kombuisco-18-later-features`) · L, not scheduled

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
- The Microsoft Teams app and bot (`src/teams/`, `apps/msteams/`), removed by D3.
- Jira and Bitbucket reads (`src/services/devtools/`) and the write gate (`src/services/devtools/writes.js`).
- The Security, Infrastructure and Operations apps, with their refusals and approvals (Phases 19, 21, 22, 23).
- The public ideas portal (`/product/f/<token>`, Phase 25a), as D8 decides.
- The model boundary: models only through the AI module (`nooblyjs-core/ai`) and Platform's `checkAgentWork()`.

## Part 3: what is retired by the KombuisCo design

Retired only when D3 and K17 are done, never before:

- The Electron window (`apps/electron/`), removed by D3.
- The web portal as a client for teams; it stays for Admin only (D3).
- Local sign-in, once the owner decides to remove it (K03.7).
- L3 auto-merge (K05.6).
- The GitHub-only forge, if D5 and K06.7 replace it (GitHub kept only if wanted).

## Part 4: the open work the owner has not yet scheduled

- The phases of the old roadmap that were still open (Phase 12 tenant run, Phase 13 pilot, Phases 27 and 29 to 34) went
  with it under D1. Any of them the owner still wants comes back as a K phase or an entry here.
- Architecture question 5 (compliance) and question 4 (semantic search) are D9 and wait for the owner.
- Jira and Target Process sync (moved out of the first build by D5). Scheduled after the folder model is proven.

---

## Specs: where each phase is built

| Phase | Spec folder | Status |
| --- | --- | --- |
| K01 | `.claude/specs/kombuisco-01-brand-and-components/` | [v] built 2026-12-05, verified 2026-12-06 |
| K02 | `.claude/specs/kombuisco-02-api-and-store/` | [v] built 2026-12-05, verified 2026-12-06 |
| K03 | `.claude/specs/kombuisco-03-identity-and-access/` | [v] built 2026-12-06, verified 2026-12-06 |
| K04 | `.claude/specs/kombuisco-04-commons-and-teammates/` | [v] built 2026-12-06, verified 2026-12-06 |
| K05 | `.claude/specs/kombuisco-05-approvals-and-gates/` | [v] built 2026-12-06, verified 2026-12-07 (inbox studio filters, saved views and Board open, K05.7) |
| K06 | `.claude/specs/kombuisco-06-integration-services/` | [-] deferred by the owner, 2026-12-06: the local folder first; git sync later |
| K07 | `.claude/specs/kombuisco-07-clients/` | [x] built 2026-12-07, waiting for review (not yet loaded in Edge or run in VS Code's Extension Development Host) |
| K08 | `.claude/specs/kombuisco-08-product-studio/` | [x] spec written 2026-12-05 |
| K09 | `.claude/specs/kombuisco-09-design-studio/` | [x] spec written 2026-12-05 |
| K10 | `.claude/specs/kombuisco-10-build-studio/` | [x] spec written 2026-12-05 |
| K11 | `.claude/specs/kombuisco-11-ops-studio/` | [x] spec written 2026-12-05 |
| K12 | `.claude/specs/kombuisco-12-security-capability/` | [x] spec written 2026-12-05 |
| K13 | `.claude/specs/kombuisco-13-improvement-loop/` | [x] spec written 2026-12-05 |
| K14 | `.claude/specs/kombuisco-14-verify-and-repair/` | [x] spec written 2026-12-05 |
| K15 | `.claude/specs/kombuisco-15-previews-and-qa/` | [x] spec written 2026-12-05 |
| K16 | `.claude/specs/kombuisco-16-autonomy-and-risk/` | [x] spec written 2026-12-05 |
| K17 | `.claude/specs/kombuisco-17-migration-and-cutover/` | [x] spec written 2026-12-05 |
| K18 | `.claude/specs/kombuisco-18-later-features/` | [x] spec written 2026-12-05 |

Each spec folder holds `requirements.md`, `design.md` and `tasks.md`, as the other phases do. Status is ticked here by the
owner when its test script passes and the owner has reviewed it (`[v]`).

## Bugs and changes

Bugs and small changes outside a phase (`BUG-NNN`, `CHG-NNN`): a bug fix starts with a failing test, a commit message
starts with the ID, and a change updates the document it alters. Only the owner ticks `[v]`.

- [x] **CHG-001. What people see says KombuisCo** (D2, ahead of K17). The frame takes a brand (`createShell({ brand })` in
      `nooblyjs-core`; the host's is `src/brand.js`): tab titles, the rail's mark and the favicon are KombuisCo's. Every
      page, message, email and Jira or Bitbucket comment the host and its apps write says KombuisCo, and so does the Edge
      extension (name and icons). Left as they are: code identifiers until K17, code comments, and the Microsoft Teams
      bot's copy, because its registered app is still NooblyJS until D3 removes it.
- [x] **CHG-002. The documents point at the KombuisCo documents** (D1 follow-up). `CLAUDE.md`, `README.md`, the apps'
      `CLAUDE.md` files, ADR-001, the porting guide and the doc tooling. The shared rules are
      `.claude/steering/kombuisco-shared-rules.md`, copied into each app as `.claude/steering/kombuisco.md` (the `nooblyjs-ai.md`
      copies are gone); `npm run docs:okf` and `npm run steering:sync` work again.

- [x] **CHG-009. No mock integrations: a feature with no real adapter shows as Unavailable** (owner's request,
      2026-12-07). The mock security scanner, test runner, infrastructure provisioner, deployer and monitor, and the
      Teams meeting simulator, are out of the product and into the tests' fixtures (`*/test/fixtures/fake-*.js`,
      `test/fixtures/teams-simulator.js`); the tests hand them in (`register(..., { scanner, testRunner, provisioner,
      deployer, monitor })`, or `createApp({ adapters })` through `test/fixtures/adapters.js`, which the host passes to
      each app as `host.adapters`). With none, each says **Unavailable** on its pages and in its API and does nothing
      pretended: no scan, no test in an environment, no environment built or drift checked (503
      `provisioner_unavailable`), no deploy (503 `deployer_unavailable`), no error budget read or goal measured, no
      `/dev/teams`, and an on-call alert with no Teams channel is recorded as skipped. Scripted drafts (threat models,
      architecture, test analysis, release notes, incident reviews, infrastructure drafts, elicitation, business cases,
      feedback) are refused outside test runs (503 `teammates_unavailable`) when no teammate can draft. The Factory's
      scripted coding agents stay in its run machinery but are refused outside test runs, and its demo repository,
      scripted agents and sample test runs and defects are seeded only in test runs. The real adapters are CHG-010 to
      CHG-016 below.
- [ ] **CHG-010. A real security scanner** (Security). Choose the SAST, SCA, secrets and container/DAST tools
      ([PLACEHOLDER]), add an adapter in `src/apps/security/src/scanners/` with the interface the fake keeps
      (`scan`, `sbom`, `scanEnvironment`), select it with `SECURITY_SCANNER`, and keep every gate's text honest about
      what it scanned. Until then scanning is Unavailable and a run's security gate is skipped, never passed.
- [ ] **CHG-011. A real test runner in environments** (Factory · Test). Choose the runner for journeys, performance and
      accessibility against a live environment ([PLACEHOLDER]); an adapter in `src/apps/factory/quality/src/runners/`
      selected by `TEST_RUNNER`. Needs CHG-012 (an environment to test).
- [ ] **CHG-012. A real infrastructure provisioner** (Infrastructure, I9). Choose the cloud and the
      infrastructure-as-code tool ([PLACEHOLDER]); an adapter in `src/apps/infrastructure/src/provisioners/`
      (`plan`, `estimateCost`, `apply`, `detectDrift`) selected by `INFRA_PROVISIONER`, with its credentials by name
      (`*_ref`). Until then designs are drafted and approved but nothing is built.
- [ ] **CHG-013. A real deployer** (Operations). Choose the deployment tool and the feature-flag tool for the rollout's
      traffic share ([PLACEHOLDER]); an adapter in `src/apps/operations/src/deployers/` selected by
      `OPERATIONS_DEPLOYER`. Needs CHG-012.
- [ ] **CHG-014. A real monitoring platform** (Operations). Choose it ([PLACEHOLDER]); an adapter in
      `src/apps/operations/src/monitors/` (`burned`, `measure`) selected by `OPERATIONS_MONITOR`, so SLO budgets, alerts
      and outcome reviews read production.
- [ ] **CHG-015. Microsoft Teams in a tenant** (the Phase 12 tenant run, which went under D1). Register the bot
      (`TEAMS_BOT_APP_ID`) and the on-call channel (`TEAMS_ONCALL_CONVERSATION`) in a tenant; until then Teams is
      Unavailable outside the tests and the Agents Playground. Decide with D3 whether the bot keeps the NooblyJS
      registration.
- [ ] **CHG-016. Real coding runs in the Factory** (with K10). The line's stations run on a real coding agent through
      the AI module, on repositories from `build/repos.yaml` (or K06's git sync); the scripted agents and the demo
      repository stay test fixtures. Decide which repositories the factory may work on first.

- [x] **CHG-017. No standalone product strategy** (owner's request, 2026-12-07). Phase 25b's strategy documents
      (vision, positioning, personas, competitors: one set for the whole workspace, on the Portfolios page) are removed:
      the Product strategy card, the strategy document page (`/product/strategy/:id`), the API (`/strategy-docs`), the
      four templates, the `strategy/` folder's repo, and what the drafting agents and `designInputs` read from them.
      A product's vision and positioning belong to the product (PM-STR-01, K08). Files already in `product/strategy/`
      are left on disk and no longer read. Also removed: the Product board's **Portfolios & products** button, which
      repeated the sidebar's Portfolios row.

- [x] **CHG-018. Objectives in their portfolio** (owner's request, 2026-12-07). An objective names the portfolio it
      belongs to (`portfolio` on `POST` and `PATCH /product/api/v1/objectives`, checked against the catalogue, carried
      along when the portfolio is renamed) and shows in that portfolio's card on the Portfolios page, above its work,
      with its key results, what serves it and the forms that change them (`public/js/objectives-panel.js`). Objectives
      with no portfolio show in **Objectives in no portfolio**. The Objectives page (`/product/objectives`) and its
      sidebar row are removed. The seed story's three objectives are in Digital. Each portfolio's work also moved
      inside its card (same day).

- [x] **CHG-019. No sample data** (owner's request, 2026-12-07: "remove all the false data seeding. Delete it from the
      project completely"; scope chosen: the product writes none, and the tests keep the story). KombuisCo writes only
      system files and each app's default files, at every start and from every `npm run seed` command; no people,
      teams, teammates, items, findings, designs, repositories, activity, spend or metrics history. The Acme Retail
      story moved into test fixtures (`test/fixtures/sample-story/`, `src/apps/<app>/test/fixtures/sample-story/`) and
      reaches KombuisCo only through `createApp({ sampleStory })`, refused outside a test run, as `host.sampleStory.<name>`.
      Gone: `NOOBLY_SAMPLE_DATA`, the blank/sample marker, each app's `POST …/seed` endpoint (Product, Security,
      Infrastructure, Operations) and the `content` option of `seed()`. Defaults that named the story (Security's
      owners and security teammates, Infrastructure's slots promotion path, Product's standards, the Teammates owner and
      cost centres) are blank or `[PLACEHOLDER]`. `npm run seed -- --reset` now moves the folder aside instead of
      wiping it.

- [x] **CHG-020. The Commons is open to everyone** (owner's request, 2026-12-07: "commons should be available to
      everyone"). A new permission, `commons`, reads the Commons channels one may see, the teammates' list and the
      event stream, and posts in a channel. Every person has it, with or without a role in the factory's
      `access.yaml`, so a person with no role signs in to `/v1` (for the Commons only; everything else answers 403)
      instead of being refused; a teammate or service has it through `read`, and posts only with `write`. Without `read`
      the event stream carries only the Commons' events. Restricted channels (Security's) stay closed to non-members.
      Making a channel still needs `write`. Fixed in code (`src/kombuisco/identity/roles.js` `withCommons`), so no file can
      take it away. Tests: `test/kombuisco/commons-everyone.test.js`.

- [x] **CHG-021. Features are added under their epic** (owner's request, 2026-12-07: "allow me to create features under
      the epic in the epic area and on the epic edit screen"). On Portfolios each epic has its own **Add a feature** box
      under its features, which are indented under it; the separate Feature and Epic form at the foot of the work list is
      gone. An epic's page has a **Features** card listing its features, with the same box, while reading the epic and
      while editing it (adding one redraws only that card, so unsaved text in the document is kept). `GET
      /product/api/v1/epics/:id` returns the epic's `features`. Writes still go through `POST /catalogue/features` (draft).

- [x] **CHG-022. A portfolio's objectives are laid out in distinct sections** (owner's request, 2026-12-07: "make it look
      better making the sections more distinctive"). Each objective on Portfolios is a card in three bands: its id,
      title, horizon and progress; its **Key results** and **What serves it**, each in a shaded panel with its own
      heading and action (side by side on a wide screen); and a footer with **Move to** (and, for an objective in no
      portfolio, **Put in**). A Now objective has the accent colour on its left edge; the Objectives heading has a
      count. Layout only: the same data, writes and labels (`public/js/objectives-panel.js`, `css/product.css`).

- [x] **CHG-023. A portfolio's value streams and products are rows, and a product is put in a value stream from its row**
      (owner's request, 2026-12-08: "have [products] under a Products header in rows like Epics and allow them to be
      assigned to value streams or add a new value stream"). On Portfolios each portfolio card has a **Value streams**
      section (a row per value stream, linking to its document, with its products' count, and the box that adds one) and
      a **Products** section (a row per product, in the value streams' order: its name, which opens its form as its label
      did, where it is built, and its value stream). Beside each product an Approver chooses another value stream, none,
      or **New value stream…**, which makes it (`POST /catalogue/value-streams`, draft) and moves the product into it
      (`PATCH /catalogue/products/:name`, approve). The box that adds a product is one per portfolio, with an optional
      value stream. No API change.

- [x] **CHG-024. A portfolio's strategic themes are pills, pressed to choose them** (owner's request, 2026-12-08: "show me
      the pills of available themes and I can just select or deselect them … and remove the change themes screen"). Each
      portfolio card shows every strategic theme as a pill under **Works towards**; an Approver presses one to add it or
      take it away, saved at once (`PATCH /catalogue/portfolios/:name { themes }`), and the page says what changed.
      Anyone else sees the themes the portfolio works towards. The **Change themes** button and its Save and Cancel are
      gone. No API change.

- [x] **CHG-025. A product's value stream is a pill in its row** (owner's request, 2026-12-08: "remove the assign and drop
      down of value stream in the product panel and instead show available value stream pills"). Each product row shows
      the portfolio's value streams as pills, its own pressed; an Approver presses one to put the product in it, or the
      pressed one to take it out, saved at once (`PATCH /catalogue/products/:name { valueStream }`). Anyone else reads
      the value stream in the row. The box that adds a product has the same pills, chosen before Add (anyone who may
      draft). Replaces CHG-023's drop-down, its Assign button and its New value stream option: a new value stream is
      added in the Value streams section above, and shows as a pill in every row. No API change.

## Change log

- **2026-12-05.** Created. Read the KombuisCo steering docs and the design brief, checked the code against them, and recorded
  125 deleted tracked files in the working tree (D1). No code was changed.
- **2026-12-05.** Owner answered D1 to D11 (see Part 0). Jira and Target Process sync moved to Part 4; K06 rewritten for git only.
- **2026-12-05.** K01 built: tokens, fonts, brand assets, 74 icons and 29 `kr-` elements in `public/kombuisco/`, the gallery at
  `/dev/kombuisco`, ADR-002. The frame's own brand is open (K01 tasks, Open).
- **2026-12-05.** The owner confirmed D7 (server-sent events) and accepted K02-1 to K02-12. CHG-001 (what people see says
  KombuisCo) and CHG-002 (the documents point at the KombuisCo documents) done; K01's open point on the frame's brand is closed by
  CHG-001.
- **2026-12-06.** K01 to K03 verified by the owner. D9 decided: models come from the `nooblyjs-core` AI service, with its credentials set there and selected in the AI teams settings. D11: the Security Lead is Jeff (a person; the seed has no Jeff yet, so the access file must name them when real).
- **2026-12-06.** K06 deferred by the owner: the focus is the local folder. Git remote for code: GitHub (the owner's choice, not Bitbucket). K07 first slice built: the records client (`apps/kombuisco-client/records.js`) and the markdown save on PATCH (K07.8, K07.9). The Chrome and VS Code clients are not started.
- **2026-12-06.** D11: Jeff Jefferson is the Security Lead and an Approver (seeded in access.yaml and the people folder, id jeff-jefferson). Sable keeps its Security Lead role.
- **2026-12-06.** K05 built: named approvers, the votes (approve, or send back with a reason posted to the thread), the four gates' states, blockers in words (ADRs for a design package), go-live with two approvers, delegation, the inbox, and the L3 auto-merge removed from the factory. Decisions in `.claude/phases/kombuisco-05-summary.md`. K04 verified by the owner.
- **2026-12-06.** K04 built: the Commons attention rules (named-only notifications, AI reply budget per thread, a stage check for posting, send-backs), the teammate registry (stages, owner and evaluation for active), the hire flow, memory as one note per file, SKILL.md skills with the core safety rules, and the sixteen starting teammates with the named mapping. Decisions in `.claude/phases/kombuisco-04-summary.md`.
- **2026-12-06.** K03 built: Google and Entra ID sign-in with PKCE, the factory token and its refresh, roles from
  `access.yaml` (for the portal's session too), service identities for teammates and integration services, secrets by
  name, local sign-in kept (D4). Decisions K03-1 to K03-13 in the spec's design, for the owner's review.
- **2026-12-06.** CHG-003: the wiki removed in full (owner's decision). The Knowledge app (`nooblyjs-ai-knowledge`, `src/apps/knowledge/`) is gone, with its mount at `/wiki`, its home tile, its rail entry, its activity filter and budget line, and the `knowledge` host service. Product's architecture Knowledge tab and its search and link routes, and the Design and Product drafts' wiki context, are removed; a draft now keeps the stage's own context. The Software Factory's handoff no longer reads the wiki, and Operations keeps an accepted post-incident review on the incident. Platform's "index into Knowledge" repository toggle, the Knowledge indexer pool and the redaction guardrail are removed; the governance tests use `dependency-adr` instead. Kept on purpose: a spec's own linked-knowledge list (`PUT /specs/:id/knowledge`), readiness evidence and the flagged-answer handling, which are the Product Factory's records. The data folder `system/wiki` on each machine is not deleted, and git keeps the code. Open: the all-systems monthly total stays at $11,600 (the owner's figure, not the sum of the systems). Strategy step 3 (the value-stream budget) was failing before this change and still does.
- **2026-12-06.** K07.1 and part of K07.5 built: the Chrome side panel in `apps/chrome-extension/` (renamed from `apps/edge`), with the factory's health, sign-in, and the gates waiting for the person; the Jira reader renamed to KombuisCo's message names. `npm run test:chrome` checks it in Playwright's Chromium. K07.2 (a factory record linked to a Jira issue) waits for the Factory API to look a record up by an external key; K07.3 and K07.4 not started.
- **2026-12-06.** K07.6 in part: the VS Code tree views (`apps/vscode-extension/extension.js`, `apps/kombuisco-client/tree.js`). One KombuisCo view in the Explorer, read only: Waiting for me, My work (filtered here, as the list has no mine filter), Work items by type, Products, Teammates and Commons. A record opens through the `kombuisco:` file system; a channel opens its posts as an untitled read-only document. Tested against a live KombuisCo (`test/kombuisco/client-tree.test.js`, 8 checks) and with a stub `vscode` (`test/kombuisco/vscode-tree.test.js`, 6 checks). Not built: pull requests waiting (no route in the Factory API yet), the task and teammate commands, and the webviews. Not loaded in VS Code's Extension Development Host yet.
- **2026-12-06.** BUG-001: the KombuisCo view said it could not reach KombuisCo, with "fetch failed", when kombuisco.url used https for a KombuisCo that serves plain http. The view now names the address it tried, says to check the scheme, and gives a missing address its own message. Test: `test/kombuisco/vscode-tree.test.js` (BUG-001 case). The KombuisCo itself was healthy; the address was the cause.
- **2026-12-07.** K05 verified by the owner (K05.3 is now done through the clients; K05.7's studio filters, saved views and Board stay open). K07 built in full: the lookup by external key and the link from the side panel (K07.2), the extension pages (K07.3), notifications with the new `GET /v1/commons/posts` (K07.4), the side panel's compact gate and record card (K07.5), the VS Code commands, webviews, review and run views and sign-in (K07.6), and the status bar and activity-bar mark (K07.7). The Factory API gained `external`, `assignee` and `review` on `GET /work-items`, and `GET /commons/posts`; the seed links ST-311 to DEL-311, gives TK-118 an open pull request, and adds AR-002 (a technical design). Both extensions carry copies of `public/kombuisco/` and `apps/kombuisco-client/` (`npm run clients:sync`, checked by a test). Decisions in `.claude/phases/kombuisco-07-summary.md`.
- **2026-12-07.** CHG-004: a portfolio and a product each have an optional description (one line, at most 300 characters), like a strategic theme. It is given when the portfolio or product is added (draft) and changed or cleared from its Change form (approve); the Portfolios page shows a portfolio's under its name and a product's on its label. `catalogue.yaml` keeps `description` on each, the catalogue returns it (null when there is none), and a change emits `catalogue.portfolio_described` or `catalogue.product_described`. The portfolio card's **Rename or remove** button is now **Change**. Test: `src/apps/product/test/routes/strategy.test.js` (CHG-004).
- **2026-12-07.** BUG-002: the rail showed the wiki (`nooblyjs-ai-knowledge`, `/wiki`) as missing. CHG-003 took it out of the seed, but a data folder made before kept its line in `system/config/hosted-apps.yaml`, and the loader treated it as an app that failed to start. `src/hosted-apps.js` now has `REMOVED`: at each start the line of a removed app is taken out of `hosted-apps.yaml` once (comments and other lines kept, its data folder left alone), and until then the entry is skipped and never shown. The owner's data folder's `work-roles.yaml` also lost its wiki steps (now the same as the seed). Tests: `test/hosted-apps.test.js` (BUG-002).
- **2026-12-07.** BUG-003: two K07 display faults. A channel's post list (`GET /v1/commons/channels/{id}/posts`) gave each post without its words, since the index holds no bodies; each post on the page now comes with its `body`. A teammate's model is `{ default, escalate_to }` in its definition, and the client views passed the object to the model badge, which showed "[object Object]"; `modelOf()` in `apps/kombuisco-client/views.js` takes the default (copies synced). Tests: `test/kombuisco/api.test.js`, `test/kombuisco/clients-api.test.js` (BUG-003).
- **2026-12-07.** CHG-005: the Commons, the team message board, in the web portal, in the rail place the wiki left (owner's suggestion). A built-in app at `/commons` after Home (`COMMONS` in `src/built-in-apps.js`, `public/js/modules/commons.js`, `public/js/pages/commons/`, `public/css/commons.css`): channels, a channel's threads and replies drawn with `<kr-commons-post>`, a box to post or reply with a type, notify by `@name` or by pressing a person or teammate, **For me** (`?notify=me`), starting a studio channel, and new posts over `GET /v1/events`. It calls `/v1/commons` with the portal's session and CSRF token, so the factory's attention rules apply. Documented in `kombuisco-teammates.md` (Where people use it). Tests: `test/commons-board.test.js`.
- **2026-12-07.** CHG-006: nooblyjs-core's AI service is registered in `app.js` (D9) and the teammates can run on Claude Code on this computer (owner's request). `app.js` creates `serviceRegistry.aiservice(AI_PROVIDER)` for anthropic, bedrock, vertex, azure or the new `claude-code`, and the host offers it as `host.service('ai')` (with `host.aiProvider`). nooblyjs-core's AI module gained the `claude-code` provider (`src/aiservice/common/providers/claude-code.mjs`): each request runs `claude -p --output-format json` with every Claude Code tool off, no MCP servers and an empty working folder, the prompt on stdin; it signs in as Claude Code does, needs no key, and is refused in production (here and in `src/config.js`). With `AI_PROVIDER=claude-code` every teammate, whatever its model or route, is served through the AI service's provider, its model id passed as `--model`; replies are text only (no tool loop), and a conversation is sent as one prompt. Settings: `CLAUDE_CODE_COMMAND`, `CLAUDE_CODE_MODEL`, `CLAUDE_CODE_TIMEOUT_MS`. Also fixed in nooblyjs-core: the scheduler left an unhandled rejection when the working service's async `start()` failed (seen at shutdown). Tests: `test/ai-service.test.js` (a fake `claude`, `test/fixtures/fake-claude.mjs`), `src/apps/teammate/test/services/providers-claude-code.test.js`; in nooblyjs-core `tests/unit/aiservice/common/claude-code.test.js`, `tests/unit/scheduling/asyncWorkerStart.test.js`, and the live check `tests/app/aiservice/app-ai-claude-code.js`.
- **2026-12-07.** CHG-007: no offline mock answers outside tests; a teammate with no model shows as **Offline** (owner's request). `AI_PROVIDER=mock` (and `echo`) is refused at start unless the process is a test run (`NODE_ENV=test`, or a `node --test` file, which sets `NODE_TEST_CONTEXT`), and always in production (`src/config.js`, the teammates' `createProviders`); the Playwright servers now run with `NODE_ENV=test`. A teammate whose model no provider can serve is shown as Offline (status `offline`, a derived status: the stored one is kept as `shiftStatus`) in the roster, the profile, the Team board and to other apps (`roster()`, `availability()`: `canWork: false`, `no_model`), and a task for it is refused with `no_model` ("Ada Quill is offline. No model is configured…"), nothing billed. Product's drafting no longer plays its scripted draft when Teammates is missing, the teammate isn't hired or is Offline: it refuses before queueing (`teammates_unavailable`, `teammate_not_hired`, `teammate_offline`); Design's drafter likewise. The scripted answers (`scripted`, `scripts.yaml`) are now played only in test runs. Tests: `src/apps/teammate/test/services/offline.test.js`, the mock tests in `host-tasks.test.js` and `test/no-mocks-in-production.test.js`.
- **2026-12-07.** CHG-008: a chat on the teammate profile (owner's request). The profile opens on **Chat with <name>**: each message is a task on a conversation thread (`POST /teammates/api/v1/teammates/:id/tasks` with `thread`, streamed), so it is checked, billed and recorded like any other work and the teammate sees the earlier turns; the answer shows which model served it and its cost. `GET /teammates/:id/conversations` lists the conversations you started with that teammate and `GET /teammates/:id/conversations/:threadId` reads one back; nobody else can read them (a thread records `startedBy`). The chat is disabled, saying why, while the teammate is Offline, paused or off shift. Code: `src/apps/teammate/public/js/profile-chat.js`; test: `src/apps/teammate/test/routes/conversations.test.js`.
- **2026-12-07.** CHG-009: no mock integrations; a feature with no real adapter shows as **Unavailable** (owner's request: "remove all the mocks … just show the feature as unavailable"; the mock code out of the product, the work to build the real ones as CHG-010 to CHG-016). Security scanning, testing in environments, provisioning and drift, deploying, monitoring and the Teams simulator each say Unavailable with nothing configured; the mocks are test fixtures the tests hand in (`test/fixtures/adapters.js`, `host.adapters`). Scripted drafts and the Factory's scripted coding agents are refused outside test runs; the Factory's demo repository and samples are seeded only in test runs. Tests: `src/apps/infrastructure/test/unavailable.test.js`, the CHG-009 tests in `src/apps/security/test/findings.test.js` and `src/apps/operations/test/register.test.js`, and `test/no-mocks-in-production.test.js`.
- **2026-12-07.** CHG-017: no standalone product strategy (owner's request). The strategy documents (vision, positioning, personas, competitors) are gone from the Product app, its API, its templates, the drafting agents' context and the docs; per-product vision stays the K08 design (PM-STR-01). The Product board's Portfolios & products button went too (the sidebar has Portfolios). Tests: the CHG-017 tests in `src/apps/product/test/agents.test.js` and `test/routes/planning.test.js`.
- **2026-12-07.** CHG-018: objectives sit in their portfolio's card on the Portfolios page, above its work, and the Objectives page is gone (owner's request). An objective names its portfolio; one with none shows in Objectives in no portfolio. Each portfolio's work moved inside its card too. Tests: the CHG-018 test in `src/apps/product/test/routes/planning.test.js` and the Objectives step of `test/e2e/customers.story.js`.
- **2026-12-07.** BUG-004: KombuisCo did not work after its data folder was deleted (owner's report): no app loaded, and `product/`, `design/` and the other folders never came back. The owner's data folder is also a git repository, so its `.git`, README and setup scripts stayed, the folder was not empty, and the start skipped the first-start seed; `system/config/hosted-apps.yaml` and the other system files were never written again. Now a data folder is new when none of its seven capability folders has anything in it (`isFreshDataDir()` in `src/seed/index.js`), whatever else sits at its top. At every start the host makes any capability folder that is missing (`ensureCapabilityFolders()`) and writes back any system file that is missing as its default (`seedDefaults()`: the blank version where the seed copy carries samples). The lifecycle engine, Product, Design, Operations, Infrastructure, Security and the Factory's Test section each get `restoreDefaults()`, which the host calls when their folder is not new: the templates, standards, policies and rules they need to run come back, never over a file that is there and never the sample story. Documented in `seed.md`, the hosted-app contract (`kombuisco-shared-rules.md`) and the porting guide. Test: `test/data-folder.test.js` (BUG-004).
- **2026-12-07.** CHG-019: no sample data (owner's request, after the BUG-004 work seeded the Acme story and ten teammates into the owner's real data folder: each app took a folder without a "blank" marker for one that wanted the samples). KombuisCo now writes only the system files and each app's default files; the Acme Retail story is a test fixture, written only by the tests (`writeHostStory()` before the start, then `createApp({ sampleStory })`, which the host hands to the lifecycle engine, the factory core and each app as `host.sampleStory.<name>`; `createApp` refuses it unless `config.testRun`). Moved to fixtures: the host's people, teams, repositories, activity, spend and metrics history; the lifecycle items and approvals; the factory core's EP-031 and named teammates (`NAMED`); Product's 53 story files; Design's PRD-027 design; Security's findings; Infrastructure's INF-031 design, environments, run, drift and cost; the Factory's demo repository, scripted agents and sample runs (`examples/noobly/` is gone); the Test section's analysis; the Teammates roster, timesheets, invoices, schedule and board. Removed: `NOOBLY_SAMPLE_DATA`, `isBlank()`/`BLANK_FILES` and the seed marker, the `content` option, and the `POST /seed` endpoints of Product, Security, Infrastructure and Operations. `scripts/seed.js` writes system files in every mode; `--reset` moves the folder aside. Documented in `seed.md`, `CLAUDE.md`, the hosted-app contract (`kombuisco-shared-rules.md`) and the porting guide. Tests: `test/no-sample-story.test.js` (no shipped code imports a story, no seed folder holds one), `test/data-folder.test.js`, `test/blank.test.js`, `test/seed.test.js`, and each app's seed tests.
- **2026-12-08.** CHG-025: a product's value stream is a pill in its row; the drop-down and Assign are gone (owner's request).
- **2026-12-08.** CHG-024: a portfolio's strategic themes are pills, pressed to choose them; the Change themes screen is gone (owner's request).
- **2026-12-08.** CHG-023: a portfolio's value streams and products are rows; a product is put in a value stream, or a new one, from its row (owner's request).
- **2026-12-07.** CHG-022: a portfolio's objectives are laid out in distinct sections (owner's request).
- **2026-12-07.** CHG-021: features are added under their epic, on Portfolios and on the epic's page, also while it is
  being edited (owner's request).
- **2026-12-07.** BUG-006: the Commons said "This needs the read permission, which your roles do not give." for the
  owner (owner's report). The factory folder was made at the first start, before anyone had signed in, so its
  `access.yaml` named no Admin, and the owner had no `/v1` role at all. Now, while the factory has no Admin, the host's
  active Owners are made its Admins: at every start and whenever someone becomes an Owner (first sign-in, an
  invitation, a change of access role). It never takes a role away and does nothing once anyone is an Admin
  (`ensureAdmins()` in `src/kombuisco/index.js`). With CHG-020, the same day: the Commons is open to every person, role or
  not.
- **2026-12-07.** BUG-005: Home · For you said "Home couldn't show this page." for anyone whose work role is Architect (owner's report). CHG-003 removed the wiki and with it the API's `models` panel ("Models to review"), but the Architect page (`public/js/pages/home/for-you-architect.js`) still read `data.panels.models.unavailable` and threw. The panel is gone from the page, and from the e2e check in `test/e2e/people.spec.js`. Test: `test/home-pages.test.js`, which checks for every work role with a layout that each panel its For you page reads is in the API's answer, for both scopes.
