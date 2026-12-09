---
type: Steering
title: 'Kombuis: the shared rules'
description: The rules every part of the Kombuis solution follows (the host, src/kombuisco/ and each app under src/apps/), and where the design that owns each one lives. Copied into each app as .claude/steering/kombuisco.md by npm run steering:sync.
tags: [kombuisco, steering, shared]
---

# Kombuis: the shared rules

> The solution root owns these rules. `npm run steering:sync` copies this file, byte for byte, into each app as
> `src/apps/<app>/.claude/steering/kombuisco.md`; never edit a copy. Every path below is from the solution root.
> Replaces `nooblyjs-ai-shared-rules.md`, removed with the other NooblyJS steering documents under D1 (2026-12-05).

## What Kombuis is, and where its design lives

Kombuis is the platform's name and kombuisco the project's (owner decision, 2026-12-08; before that KombuisCo, Kraal from 2026-12-05, and NooblyJS). It is a software factory for the engineering lifecycle: idea,
product package, design package, build, go-live and operate, where AI teammates draft and people decide. The design is
the target; the code is moving to it phase by phase.

| Document | Owns |
| --- | --- |
| `.claude/steering/kombuisco-architecture.md` | The components (A1 to A8), principles, agent catalogue |
| `.claude/steering/kombuisco-application-architecture.md` | API first, files only, the folder layout, clients, sign-in, integration services (APP-1 to APP-6) |
| `.claude/steering/kombuisco-teammates.md` | AI teammates, their registry, memory and skills, and the Commons |
| `.claude/steering/kombuisco-product-studio.md`, `kombuisco-product-studio-ux.md` | Product Studio, with UI/UX |
| `.claude/steering/kombuisco-design-studio.md`, `kombuisco-build-studio.md`, `kombuisco-ops-studio.md` | The Design, Build and Ops studios |
| `.claude/steering/kombuisco-security-and-gaps.md` | The Security capability and the ranked features |
| `.claude/steering/kombuisco-ui-brief.md` and `.claude/steering/design/` | The UI brief; the design export (90 artboards, `*.dc.html`, named by studio: `P-`, `D-`, `B-`, `O-`, `S-`, `C-`, `T-`, `H-`, `X-`, `XP-`, `VS-`, `Gate…`), its `canvas.json`, tokens and brand |
| `.claude/specs/kombuisco-roadmap.md` | **The one roadmap**: every phase (K01 to K20), the owner's decisions (D1 to D11, and the answers of 2026-12-08 in `.claude/steering/design-gap.md` §16), status |
| `.claude/specs/kombuisco-NN-<name>/` | Each phase's requirements, design and tasks |

Where the design brief and a studio document disagree on a screen, the brief wins for layout and copy and the studio
document for behaviour. When work changes scope or architecture, update the document that owns it.

## The code today

- **The host** (`app.js`, `src/`) is the NooblyJS host: one process that signs people in, serves one frame, drawn by
  the host since K08 (`src/shell/`, `public/js/frame/`; its rail from `system/config/shell.yaml`, its words from
  `copy.yaml`) on the `nooblyjs-core` UI kit (`/ui/`) and loads the apps in `src/apps/` (Product, Design, the Software Factory,
  Infrastructure, Security, Operations, Teammates, Knowledge). Its lifecycle engine is in `src/lifecycle/`.
- **Kombuis's factory core** (`src/kombuisco/`, K02) is the target's store and API: the factory folder (`data/kombuisco/`), the
  store library, the in-memory index, runs, and the Factory API at `/v1` (`src/kombuisco/api/openapi.yaml`). New work goes
  through it; the old routes move onto it over K08 to K11. Who may call `/v1` and do what comes from the factory's
  `settings/access.yaml` and `src/kombuisco/identity/` (K03), whether the caller has a factory token or the portal's session.
- **Names.** Everything a person sees says Kombuis. Code identifiers (package names such as `nooblyjs-ai-product`, the
  `NOOBLY_*` environment variables, cookie names, data folder names) keep their NooblyJS names until K17 (D2).

## Stack (non-negotiable)

- **Node.js, ES modules, no build step.** The host uses Express 5; Kombuis's core uses plain `node:http` handlers with an
  in-house router. The front end is plain HTML, CSS and JS with native ES modules and web components (`kr-` elements in
  `public/kombuisco/`). No React, JSX, TypeScript, bundlers or CSS frameworks.
- **Storage is files only** (APP-1, A8): markdown with YAML front matter for records, `.yaml` for settings, append-only
  daily logs for events and audit. No SQLite, Mongo, Postgres or any other database. Writes are atomic (temporary file,
  then rename) with path-segment validation: the FsStore pattern in the host, the store library (`src/kombuisco/store/`)
  for the factory folder.
- **Minimal dependencies**, all in the one root `package.json`.
- **Tests** use `node:test`, offline by default (the mock AI provider, in test runs only: CHG-007). API tests start the
  server on port 0 and use the built-in `fetch`. Tests never write to Jira or Bitbucket: use `test/fixtures/atlassian.js`.

## Governance the server enforces

- Agents propose, people decide. Teammates never merge and never approve anything (D10), from any client. A teammate
  or integration service never holds the Approver or Admin role, whatever a file says (K03). People may merge, through the
  write gate only (owner decision, 2026-12-08); the merge write is not built yet.
- Every write is audited; every agent action records its actor, item, system, model route and cost.
- Models are reached only through the AI module (`nooblyjs-core/ai`). Which provider, and where data may live, is open
  (D9); direct consumer APIs are for development only.
- A person's work role only shapes their home page. Permissions come only from their access role (in `/v1`, their
  roles in `access.yaml`).
- Settings name secrets (`*_ref: ENV_NAME`) and never hold them; no secret value appears in a log, an event, a prompt or
  a response (K03).
- Approvers are named on each work item and must hold the Approver role (K05). Critical security findings block merge
  and go-live (D11).

## The hosted-app contract (today's code)

Each app in `src/apps/<app>/` exports `register(app, serverManager, options)` from its `index.js`; the host finds it
through `LOCAL_APPS` in `src/hosted-apps.js` and mounts it at its path (`/product`, `/design`, `/factory`, …). An app
serves a UI module (`public/js/module.js`, a route table) and its API under `<mountPath>/api/v1`, and returns its rail
entry and navigation as data. An app never calls `serverManager.initialize()`, never listens on a port when hosted,
never writes outside its own data folder, never draws the rail or sidebar, and scopes its CSS under
`[data-module="<name>"]`. The app seeds its own folder: the host calls `seed({ reset: false })` when the folder is empty,
which writes the app's default files and nothing else, and at every other start the optional `restoreDefaults()`, which
writes back any default file the folder lost (templates, standards, policies), never over a file (BUG-004). Kombuis writes
no sample content (CHG-019): in a test run only, the host carries the sample story as `host.sampleStory.<name>`, and
`seed()` writes the app's part after its defaults. The host owns the frame so that every app sits in one rail, one
sidebar and one sign-in; since K08 the rail and each studio's sidebar come from `system/config/shell.yaml`, so an app
adds a page to a studio there, not in its own code.

## Working agreement

- Build in the phases of `.claude/specs/kombuisco-roadmap.md`. Each starts from its spec, ends with its test script passing,
  and stops for the owner's review. A phase does not start while its decisions are open.
- Status marks: `[ ]` open, `[~]` in progress, `[x]` done with tests, `[v]` verified by the owner. Only the owner ticks `[v]`.
- Every document goes under `.claude/` and follows the Open Knowledge Format v0.2: YAML front matter with `type`,
  `title`, `description` and `tags`. After adding or renaming one, run `npm run docs:okf`.
- Diagrams in steering and spec documents are Mermaid.
- Unknown company facts are `[PLACEHOLDER]`, never invented.
- Screens read their content from the data folder. No screen hardcodes records, names, labels that are data, or sample content;
  each app's folders are initialised from the seed, as the rest are (owner decision, 2026-12-08).
- Kombuis writes no sample data (CHG-019). Test data follows the fictional Acme Retail and its sample story, PRD-031
  Same-day delivery slots (EP-031 in the factory folder), kept in test fixtures; never the reference screens' sample
  product.
