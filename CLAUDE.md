---
type: Agent Instructions
title: CLAUDE.md
description: This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.
tags: [nooblyjs-ai-host]
---

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**Kombuis** is the platform's name and **kombuisco** the project's (owner decision, 2026-12-08). The name was KombuisCo from 2026-12-08, Kraal from 2026-12-05, and NooblyJS before that. It is a software factory for the engineering lifecycle:
idea → product package → design package → build → go-live → operate, where AI teammates draft and people decide. This
repository is one solution: the host (`app.js`, `src/`), the apps it hosts (`src/apps/<app>/`: product, design,
factory, infrastructure, security, operations, teammate), and Kombuis's factory core (`src/kombuisco/`). There is
**one `package.json` and one `node_modules`, at this root**. The sample organisation is the fictional **Acme Retail**
(repositories `acme/<repo>`).

**Names (D2, owner decision 2026-12-08).** Everything a person sees says Kombuis: the frame (`src/brand.js`, passed to
`createShell({ brand })`), pages, messages, the Chrome and Edge extension. Screens read the name from `src/brand.js`; they
never hardcode it. Code identifiers keep their NooblyJS names until K17: package names
(`nooblyjs-ai-*`), `NOOBLY_*` environment variables, cookie names (`noobly.sid`, `noobly.csrf`), element ids, folder
names, `src/noobly.js`. The Microsoft Teams app is still registered as NooblyJS (`apps/msteams/`), so the bot's own
copy (`src/teams/`) keeps that name until D3 removes it.

## Where the design lives

The design is the target; the code is moving to it phase by phase. **Read the document that owns a topic before
changing it, and update it in the same change when you alter scope or architecture.**

| File | Answers |
| --- | --- |
| `.claude/steering/kombuisco-shared-rules.md` | The rules every part of the solution follows (stack, storage, governance, the hosted-app contract, working agreement). Copied into each app as `.claude/steering/kombuisco.md` by `npm run steering:sync` |
| `.claude/specs/kombuisco-roadmap.md` | **The one roadmap**: phases K01 to K20, the owner's decisions D1 to D11, status |
| `.claude/specs/kombuisco-NN-<name>/` | Each phase's requirements, design and tasks |
| `.claude/steering/kombuisco-architecture.md` | The components (A1 to A8), principles, agent catalogue |
| `.claude/steering/kombuisco-application-architecture.md` | API first, files only, the folder layout, clients, sign-in, integration services (APP-1 to APP-6) |
| `.claude/steering/kombuisco-teammates.md` | AI teammates, their registry, memory and skills, the Commons |
| `.claude/steering/kombuisco-product-studio.md`, `kombuisco-product-studio-ux.md` | Product Studio, with UI/UX |
| `.claude/steering/kombuisco-design-studio.md`, `kombuisco-build-studio.md`, `kombuisco-ops-studio.md` | The Design, Build and Ops studios |
| `.claude/steering/kombuisco-security-and-gaps.md` | The Security capability and the ranked features |
| `.claude/steering/kombuisco-ui-brief.md`, `.claude/steering/design/` | The UI brief; the design export (90 artboards, `*.dc.html`, named by studio: `P-`, `D-`, `B-`, `O-`, `S-`, `C-`, `T-`, `H-`, `X-`, `XP-`, `VS-`, `Gate…`), its `canvas.json`, tokens and brand |
| `.claude/phases/` | What each phase built from K08 on: `kombuisco-NN-summary.md` |

The old NooblyJS steering documents (`product.md`, `tech.md`, `structure.md`, `roadmap.md`, `stack.md`,
`factory-product.md`, `design.md`, `nooblyjs-ai-shared-rules.md`) and the NooblyJS phase specs were removed on
2026-12-05 (D1) and are not coming back. The earlier phase summaries (NooblyJS 0 to 27, Kombuis K01 to K07), the
guides, the audits and the ADRs were removed on 2026-12-08; git history keeps them. Their decisions stand: the host owns
the frame and apps never draw it (the hosted-app contract in the shared rules), and Kombuis's own elements are the `kr-`
web components in `public/kombuisco/`.

## Current state

- **NooblyJS phases 0 to 27 are built**: the host and its frame, the lifecycle engine,
  people and onboarding, team chat, the apps, Digital Teammates, the Software Factory, Platform, Metrics,
  read and gated write access to Jira and Bitbucket, Microsoft 365, Security, Quality, Release and Operate.
- **Kombuis K01 to K05 are built and verified** (brand and components, the Factory API and files store, identity, the
  Commons and teammates, approvals and gates). **K06 (git sync) is deferred** by the owner. **K07 (the Chrome and VS Code
  clients, `apps/`) is built, waiting for the owner's review**. **K08 (the
  shell, navigation and layouts) is verified** (2026-12-09). **K09 (Product Studio's portfolio layer) is built, waiting
  for the owner's review**: `.claude/phases/kombuisco-09-summary.md`. K10 (discovery and delivery) is next.
- **The portfolio layer lives in the Product folder** (K09, owner decision 2026-12-09): products, strategic themes,
  value streams, portfolios, goals, initiatives and portfolio epics are factory-core records in `DATA_DIR/product/`
  (an *area* of the core's store, `src/kombuisco/store/layout.js`), served at `/v1`. Files there without `type` are
  the Product app's own and are never indexed. The catalogue (`product/catalogue.yaml`) was imported once; the board,
  ideas and specs read it until K10.
- **The frame reads its rail and words from the data folder** (K08): `system/config/shell.yaml` (the nine studio groups,
  each listing pages by full path) and `system/config/copy.yaml` (the frame's and the layouts' words), read at each
  request. A page that should be on a studio's sidebar goes in `shell.yaml`; the start logs pages no app serves and app
  pages on no studio. Screens use the layouts in `public/kombuisco/layouts/` (list, record page, gate page, dashboard).
- **The clients** (`apps/chrome-extension/`, `apps/vscode-extension/`) share `apps/kombuisco-client/` and the K01
  components through copies: change the source, then run `npm run clients:sync` (a test fails on a stale copy).
- **No mock integrations (CHG-009).** The security scanner, test runner, provisioner, deployer, monitor and the Teams
  simulator have no real adapter yet (roadmap CHG-010 to CHG-016), so each feature shows as **Unavailable**. Their fakes
  live in the tests (`src/apps/*/test/fixtures/fake-*.js`, `test/fixtures/teams-simulator.js`) and reach the host only
  through `createApp({ adapters })` (`test/fixtures/adapters.js`, passed to apps as `host.adapters`). Never put a mock
  back in product code.
- **No sample data (CHG-019).** Kombuis writes only system files and each app's default files: no people, teams,
  teammates, items or history. The Acme Retail story is a test fixture (`test/fixtures/sample-story/`, and each app's
  `src/apps/<app>/test/fixtures/sample-story/`) that reaches the host only through `createApp({ sampleStory })`, refused
  outside a test run, and the apps as `host.sampleStory.<name>`. Never put sample content in a seed folder
  (`test/no-sample-story.test.js`).
- Source control is **Bitbucket**. **Jira and Bitbucket are production systems.** Kombuis reads them and writes to them
  only through the write gate (`src/services/devtools/writes.js`): nothing is sent unless `DEVTOOLS_WRITES=true`, an
  Owner switched that system to Send, and a write token is set; otherwise it is recorded in the outbox. **A merge is
  allowed, but only a person may send it** (owner decision, 2026-12-08): it goes through the same gate, and a teammate or
  service never sends it. **The merge write is not built yet**; until it is, a merge happens in Bitbucket. No write
  deletes. **Tests never write: use `test/fixtures/atlassian.js`, never a real fetch.**
- **Owner decisions of 2026-12-08** are recorded in `.claude/steering/design-gap.md` §16. The new design in
  `.claude/steering/design/` is the target for every screen; each screen's structure and layout is matched to it in a
  later pass.

## Data folder layout

`DATA_DIR` (default `data/`) holds seven folders, one per capability. Every folder below is inside one of these seven;
nothing sits loose at the top except the README and setup scripts of the data repository.

```
DATA_DIR/
├── product/      Product management: objectives, specs, ideas, signals, drafts, value streams, portfolios, UI and UX
├── design/       Design: design items, NFR catalogue
├── build/        Build (the Software Factory): repos, engineering, testing, quality, scripts
├── operations/   Operations: releases and deployments (policies, seed) and infrastructure
│   └── infrastructure/   Environments, designs, runs, drift, cost, blueprints, apply rules
├── security/     Security: findings, scans, threat models, policies
├── teams/        Teams and people: squads and teams, the Teams bot's scripts and links, the people, AI teammates
│   ├── people/       One folder per person (PERSON.md, profile.md)
│   └── teammates/    Digital teammates: config, board, invoices, logs, schedules, skills, system, teammates
└── system/       Everything else: access, audit, chat, config, core (sign-in), events, kombuisco (the factory store),
                  logs, metrics, platform, workflows (the lifecycle engine)
```

- **The host store is rooted at `DATA_DIR`**: a path such as `['system', 'chat', ...]` or `['teams', 'people', ...]`
  names its folder. Hosted apps get a store rooted at their own folder (`build/` for `/factory`, `teams/teammates/`
  for `/teammates`, `operations/infrastructure/` for `/infrastructure`).
- **Integrations' folders** (owner decision, 2026-12-08): each system's links and conflicts sit in
  `system/kombuisco/integrations/<system>/` (`jira`, `bitbucket`, `target-process`, `figma`), each with `links.md` and a
  `conflicts/` folder. The integration services write only there, through the store library. Not built yet (the
  sync and Console phases).
- **The seed mirrors this layout**: `src/seed/data/` (system files only) copies each file to the same relative path
  under `DATA_DIR`. See `seed.md` for the seeding process.
- **Every start repairs the folder (BUG-004).** A folder whose seven capability folders are all empty is new and gets
  the whole seed (a data repository's `.git`, README and setup scripts don't count). Any other start makes a missing
  capability folder, writes back a missing system file as its default, and each app's `restoreDefaults()` does the same
  for its own templates, standards and policies. Never over an existing file.

## Architecture: one host, hosted apps, and the factory core

- `app.js` is the composition root and entry point (`npm start`); `src/noobly.js` mounts the platform. The host signs
  people in (dev picker, local, Entra or Google, creating a person record on first sign-in) and serves **one frame**,
  which it draws itself since K08 (`src/shell/`, `public/js/frame/`, `public/css/frame.css`) on the `nooblyjs-core` UI kit
  (`../nooblyjs-core/public/ui/`, at `/ui/`), a separate repository beside this one; core's `createShell()` still keeps
  the list of apps and their status.
  Home, Commons (the team message board, over `/v1/commons`), Platform and Dev are built-in modules
  (`src/built-in-apps.js`, `public/js/modules/`).
- **Hosted apps.** The host initialises nooblyjs-core's `ServiceRegistry` (the `serverManager`) once, then loads each
  app listed in `data/system/config/hosted-apps.yaml` through `LOCAL_APPS` in `src/hosted-apps.js` (package name →
  `src/apps/<app>/index.js`) by calling `register(app, serverManager, options)`. Mount paths: `/product`, `/design`,
  `/factory` (with its Test section, `/factory/quality`), `/infrastructure`, `/security`, `/operations`, `/teammates`.
  Each serves a UI module (`public/js/module.js`) and its API
  under `<mountPath>/api/v1`, and returns its rail entry and nav as data. An app never calls
  `serverManager.initialize()`, never listens on a port, never writes outside its own data folder, never draws the
  rail or sidebar, and scopes its CSS under `[data-module="<name>"]` (the hosted-app contract in
  `.claude/steering/kombuisco-shared-rules.md`).
- **The lifecycle engine is part of the host** (`src/lifecycle/`: items, stages, approvals, handoffs, pull requests,
  defects). It answers at `/workflows/api/v1`, keeps its files in `data/system/workflows/`, and is
  `host.service('workflows')` to the apps. Its tests are in `test/lifecycle/`.
- **Kombuis's factory core** (`src/kombuisco/`, K02) is the target's store and API: the factory folder (`data/system/kombuisco/`,
  `KOMBUISCO_DIR` overrides), the store library (atomic writes, lock files, revisions, the daily event log), the in-memory
  index with BM25 search and a file watcher, agent runs that resume after a crash, and the **Factory API at `/v1`**
  (contract: `src/kombuisco/api/openapi.yaml`; every update is a `PATCH` with `If-Match`; errors are RFC 9457 problems;
  live updates are server-sent events on `GET /v1/events`, D7). New work goes through it; the old routes move onto it
  over K08 to K11. Its tests are in `test/kombuisco/`.
- **Who calls `/v1`** (`src/kombuisco/identity/`, K03): a factory token (`Authorization: Bearer`, from `/v1/auth/session`
  for a person, `/v1/auth/token` for an integration service, or `identity.teammateToken()` for a teammate) or the web
  portal's session cookie. Either way the roles come from the factory's `settings/access.yaml` (a teammate's from its
  own definition), and what a role may do is fixed in `src/kombuisco/identity/roles.js`. The Commons needs no role: every
  person has the `commons` permission (CHG-020). While `access.yaml` names no Admin, the host's Owners become its
  Admins (BUG-006). The host's access roles
  (Owner, Approver, Contributor, Viewer) still govern the old routes, not `/v1`. `KOMBUISCO_TOKEN_SECRET` signs the tokens
  (required in production). Settings name secrets (`*_ref: ENV_NAME`) and never hold them.
- **Every agent action is a teammate task**: chat replies, Product drafts and Teams answers call
  `host.service('teammates').runTask()` (`src/services/agents.js`), which checks, bills and attributes them, after
  `host.service('platform').checkAgentWork()`. Models come from nooblyjs-core's AI service, which `app.js` registers
  from `AI_PROVIDER` (anthropic, bedrock, vertex, azure, or `claude-code`: the local `claude` command, development only,
  which then serves every teammate; CHG-006) and offers as `host.service('ai')`. In offline mode (`AI_PROVIDER=mock`, **test runs only**: `NODE_ENV=test`
  or `node --test`; CHG-007) a task plays a scripted answer (`data/system/chat/scripts.yaml`, `data/teams/scripts.yaml`);
  with no model configured the teammate shows as **Offline** and a task is refused (`no_model`). A reply can only append messages.
- **Business time** comes from `src/services/clock.js` (`host.clock` for hosted apps), which `/dev/clock` can move in
  development: never use `Date.now()` for targets or reminders.
- **Metrics** are computed from the event log (`src/services/metrics/facts.js` → `compute.js`); a new event type a metric
  should read goes in `facts.js`.

Known pitfall: nooblyjs-core registers Express 4 route patterns that Express 5 rejects, so `nooblyjs-ai-teammate` runs
core's routes on a separate core-owned Express app (`src/apps/teammate/src/core/index.js`). The registry also binds to
the first Express app it sees.

## Non-negotiable stack choices

- **Node.js, ES modules, no build step.** The host uses Express 5; the factory core uses a plain `(req, res)` handler
  with an in-house router. The front end is **plain HTML, CSS and JS** (native ES modules, web components for the `kr-`
  elements in `public/kombuisco/`). No React, JSX, TypeScript, bundlers or CSS frameworks.
- **Storage is files only:** markdown with YAML front matter for records, `.yaml` for settings, append-only daily logs
  for events and audit, all under `data/` (gitignored). No SQLite, Mongo, Postgres or any other database. Writes are
  atomic (tmp + rename) with per-path locks and path-segment validation: the FsStore pattern
  (`src/apps/teammate/src/store/fs-store.js`) in the host, `src/kombuisco/store/` for the factory folder.
- **Minimal dependencies**, all in the one root `package.json` (`nooblyjs-core` as `file:../nooblyjs-core`, the harness
  as a `file:` dependency). `app.js` also uses `helmet`,
  `compression`, `express-rate-limit`, `express-session` and `passport`.
- **Tests:** `node:test`, offline by default (mock AI provider). API tests start the app on port 0 and use the built-in
  `fetch`.

## Governance rules the code must enforce server-side

- Agents propose, people decide. Teammates are capped at the Contributor access role and **never merge or approve
  anything** (D10), from any client. **People may merge** (owner decision, 2026-12-08), through the write gate only. In `/v1` a teammate or service never holds Approver or Admin and never gets the
  approve, admin, hire or deploy permission, whatever a file says (K03-6).
- Every write is audited, and every agent action records actor, item, system, model route and cost.
- Models only through the AI module (`nooblyjs-core/ai`); which provider is open (D9). Direct consumer APIs are for
  development only. No GitHub Copilot integrations.
- A person's **work role** (PM, Architect, Developer…) only shapes their home page. Permissions come only from the
  access role (in `/v1`, the roles in the factory's `access.yaml`).

## Working agreement

- Build in the phases of `.claude/specs/kombuisco-roadmap.md`. Each starts from its spec, ends with its test script
  passing, and **stops for the owner's review** before the next phase. Only the owner marks a phase verified.
- Bugs and small changes go in the roadmap's Change log (`BUG-NNN`, `CHG-NNN`): a bug fix starts with a failing test,
  a commit message starts with the ID, and a change updates the document it alters.
- **Every document goes under `.claude/`** (phase summaries in `.claude/phases/`, specs in `.claude/specs/`, runbooks in
  `.claude/runbooks/`, how-tos in `.claude/guides/`, audits in `.claude/audits/`). Decisions are the owner's, recorded in
  the roadmap (D1 to D11) and `.claude/steering/design-gap.md` §16; there are no separate ADR files.
- **Every document follows the Open Knowledge Format (OKF) v0.2**: YAML front matter with `type`, `title`,
  `description` and `tags`; each `.claude/` folder has a generated `index.md`. After adding or renaming a document run
  `npm run docs:okf`, then `npm run steering:sync` if the shared rules changed; `test/okf.test.js` and
  `test/steering.test.js` fail until you do.
- **Diagrams in steering and spec documents are Mermaid**; a folder layout may stay a text tree.
- **Screens read their content from the data folder.** No screen hardcodes records, names, labels that are data, or sample
  content. Each app's folders are initialised from the seed, as the rest are (CHG-019, BUG-004). Owner decision, 2026-12-08.
- Use `[PLACEHOLDER]` for unknown company facts instead of inventing them.
- Test data follows Acme Retail's sample story, "PRD-031 Same-day delivery slots" (EP-031 in the factory folder), in
  the test fixtures; never the reference screens' sample product. Kombuis itself writes no sample data (CHG-019).

## Commands

`npm run test:e2e` uses Playwright with the locally installed Chromium and serves the app on port 11299 with a temp
`DATA_DIR`.

```bash
npm start                                   # node --env-file-if-exists=.env app.js
npm run dev                                 # the same, restarting on changes (nodemon)
npm test                                    # test:host then test:apps; reports in .temp/test-results/{unit,apps}.txt
npm run test:host                           # node --test --test-force-exit "test/**/*.test.js"
npm run test:apps                           # every app's tests: src/apps/*/test and the Factory's quality/test
node --test --test-force-exit test/kombuisco/*.test.js   # the factory core (K01 to K03)
node --test test/services/onboarding.test.js         # a single test file
node --test --test-name-pattern="refuses" "test/**/*.test.js"   # tests matching a name
npm run test:e2e                            # Playwright + axe (specs, then the stories; ~15 min); failures in .temp/test-results/e2e*
npm run test:chrome                         # the Chrome extension in Playwright's Chromium, against a real factory core
npm run seed                                # write the system files missing from data/ (no sample data: CHG-019)
npm run seed:blank -- --owner you@x.com     # start from scratch: system files and a first Owner (--reset moves data/ aside, never deletes)
npm run seed:clear -- --owner you@x.com     # the same, but DELETES everything in data/ first
npm run backup                              # a dated, verified copy of data/ in BACKUP_DIR (--list, --verify <name>)
npm run restore -- <backup>                 # into an EMPTY data folder (--into <dir>); verifies every hash and the audit log
npm run perf                                # the app on 10x the seed volume: times the key pages' APIs (target 1 s)
npm run perf:kombuisco                          # the factory core on 100,000 records (--records N)
npm run metrics:reconcile                   # recompute Metrics from the raw events; exit 1 on any difference
npm run trace:rebuild                       # build the trace again from every app; exit 1 on a difference
npm run docs:okf                            # give documents their OKF front matter and rewrite the indexes
npm run steering:sync                       # copy the shared rules into each app (--check to compare only)
npm run clients:sync                        # copy public/kombuisco/ and apps/kombuisco-client/ into both extensions (--check)
node scripts/make-vscode-icon-font.js       # rebuild the VS Code status bar's mark font from the mark's shapes
npm run factory -- --help                   # the Software Factory's CLI
npm run electron                            # the app in a desktop window (to be removed, D3)
npm run test:live                           # LIVE: one real model call (needs ANTHROPIC_API_KEY)
npm run test:live:devtools                  # LIVE, READ ONLY: GET requests to Jira and Bitbucket with the .env tokens
```
