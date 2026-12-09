---
inclusion: manual
type: Steering
title: 'KombuisCo: application architecture'
description: 'Target application design: API first, files only (no database), Chrome and VS Code clients, Google or Entra local then Google sign-in (Entra ID later), separate integration services.'
tags: [kombuisco, steering, target]
---

# KombuisCo: application architecture

> **Status:** Draft v1 · 2026-12-05. **Target design for KombuisCo, not yet built.** Moved from its claude.ai doc
> (https://claude.ai/artifact/6CjqvAocYU9oBGXTyB2XgX) on 2026-12-05; **this file is now the master** and the claude.ai doc is a frozen
> snapshot. Where this differs from what is built, the code is today and this file is the target; the gaps are the phases
> of `.claude/specs/kombuisco-roadmap.md`. What people see says KombuisCo; code identifiers keep their `nooblyjs` names until K17.
> Loaded on demand (`inclusion: manual`): pull it in with `#kombuisco-application-architecture` when the work touches it.

---

## Summary

This document describes how the factory is built as an application. It turns Stevie's decisions of 5 Dec 2026 into a design: the platform is an API with two thin clients, the core reads and writes only files, and separate integration services keep the master data systems in step. It sits below the [High-Level Component Architecture](kombuisco-architecture.md) and the five studio docs, and changes some of their assumptions (listed under Conflicts).

**Decisions confirmed by Stevie (5 Dec 2026):**

| ID | Decision |
| --- | --- |
| APP-1 | No database of any kind. Settings are YAML files; everything else is structured markdown with YAML front matter |
| APP-2 | The platform is primarily an API |
| APP-3 | Clients are a Chrome extension and a VS Code extension |
| APP-4 | Users sign in locally first, then with Google OAuth; Microsoft Entra ID is added later for the corporate edition (decided 2026-12-08) |
| APP-5 | The factory core connects mainly to the file system |
| APP-6 | Separate integration services sync with the master data systems: Target Process, Jira and Bitbucket |

> *Diagram in the original doc: application architecture · 2 clients, 1 API, files only, 3 integration services.*

One exception to APP-5 is unavoidable: teammates call AI models, so the core's Model Gateway reaches the model providers, and Build and Ops use sandbox runners. Everything to do with work items, code hosting and issue tracking goes through the integration services, never the core.

## Storage without a database

The factory folder is the only store. Two file kinds, one rule each:

- **YAML (`.yaml`) for settings:** anything that configures the factory and is edited rarely, such as authentication, model routes, budgets, quality gates, roles, teammate definitions and integration mappings.
- **Markdown with YAML front matter (`.md`) for everything else:** every record the factory works on, such as ideas, epics, stories, designs, tasks, test cases, approvals, Commons posts, teammate memory, agent runs, incidents and events. Front matter holds the structured fields (ID, type, status, links, approvers, revision); the body holds the prose.

### Folder layout

```text
factory/
  settings/
    factory.yaml            # edition, instance name, folder roots
    auth.yaml               # Google or Entra ID settings, allowed domains or tenant
    access.yaml             # users and groups to roles
    models.yaml             # model routes, budgets, escalation
    quality-gates.yaml
    teammates/
      picking-senior-engineer.yaml
    integrations/
      jira.yaml             # endpoint, project mapping, field mapping
      bitbucket.yaml
      targetprocess.yaml
  products/
    picking/
      product.md
      epics/EP-042-wave-picking/...   # as in the studio docs
      releases/2026.12/...
  commons/
    channels/epic-EP-042/2026-12-05-0931-working-on.md
  teammates/
    picking-senior-engineer/
      memory/               # one markdown file per memory note
  runs/
    2026-12-05/RUN-1287.md  # one file per agent run, status in front matter
  events/
    2026-12-05.md           # append-only event log for the day
  integrations/
    jira/
      links.md              # factory ID to Jira key, last synced revision
      conflicts/            # one file per conflict waiting for a person
```

### How the factory works without a database

| Need | How it is met with files only |
| --- | --- |
| Fast lookup and lists | An in-memory index built by scanning the folder at start-up, kept current by a file watcher. It is never the source of truth and is rebuilt if lost |
| Search | BM25 keyword search over the in-memory index (the existing code already uses BM25 for skills). If semantic search is needed, embeddings are written as files next to the records they describe |
| Safe writes | Write to a temporary file, then rename, so a reader never sees half a file |
| Two writers on one record | Each record carries a `revision` number in its front matter. The API requires it on every update (an `If-Match` header) and refuses stale writes, so nothing is silently overwritten |
| Several processes on one folder | The core and the integration services share a small store library that uses lock files for multi-file changes |
| Event history | One append-only markdown event log per day under `events/`, used for activity feeds and audit |
| Agent run state | One markdown file per run, updated as the run progresses; runs restart from their file after a crash |
| Backup and restore | Copy the folder. No version history is kept, as decided |

> **Built in K02 (2026-12-05, waiting for review).** The store library, index, watcher, runs and the `/v1` API are in
> `src/kombuisco/`, over `data/kombuisco/` (`KOMBUISCO_DIR`). One refinement to the table above (K02-4): a person's direct edit (D6)
> is never checked, but it moves the record's revision, by rewriting only the `revision:` line, so a client holding the
> old revision gets 409 instead of overwriting the edit. Measured with `npm run perf:kombuisco`: at 100,000 records the
> index takes about 16 s to build at start-up and about 400 MB of memory; lists answer in about 50 ms and a search in
> about 170 ms.

> **Built in K09 (2026-12-09, waiting for review): the Product folder is an area of the store** (owner decision,
> 2026-12-09; roadmap CHG-033). The portfolio layer's records live in `DATA_DIR/product/`, beside the Product app's own
> files, and the factory core serves them at `/v1` with its one index, event log and watcher. The store's *layout*
> (`src/kombuisco/store/layout.js`) maps a path such as `product/portfolios/PF-001-digital.md` to that folder, for the
> parts the core keeps there only (`products/`, `themes/`, `value-streams/`, `portfolios/`, `goals/`, `initiatives/`,
> `portfolio-epics/`, `products.yaml`, `themes.yaml`, `portfolios.yaml`); everything else of the Product folder is the
> app's. A file in those parts without `type` is the app's too, and is never indexed or changed. A product record is
> `product/products/<id>.md`; its work stays under `products/<id>/` in the factory folder.
>
> ```text
> DATA_DIR/product/              # the Product folder (the Product app's, and the core's parts below)
>   products.yaml  themes.yaml  portfolios.yaml     # the portfolio layer's settings, from the Product app's seed
>   products/delivery.md                            # a product in the register (type: product)
>   portfolios/PF-001-digital.md                    # beside the app's own pfl_digital.md (no type: not indexed)
>   themes/  value-streams/  goals/  initiatives/  portfolio-epics/
> ```

**Scale.** An in-memory index comfortably holds hundreds of thousands of records on one server. Beyond that, the folder can be split per product with one core instance per split. This is the main trade-off of having no database, and should be tested early with a realistic volume.

## The Factory API

The API is the product. Both extensions, the integration services' status views and any future client use the same API, so nothing a client can do is unavailable to another.

| Aspect | Proposal |
| --- | --- |
| Style | REST over HTTPS with JSON bodies, versioned under `/v1`, described in OpenAPI 3.1. The contract is written first, as Build does for its own systems |
| Resources | `/products`, `/work-items` (ideas, epics, stories, tasks, defects), `/artifacts`, `/approvals`, `/handovers`, `/teammates`, `/runs`, `/commons/channels` and `/posts`, `/settings` (admin only) |
| Records as returned | Each record is returned as its front matter fields plus the markdown body, with the file's `revision` as an ETag |
| Updates | `PATCH` with `If-Match`; a stale revision returns 409 with the current record so the client can merge |
| Live updates | Server-sent events on `/v1/events`, filtered by product, work item or channel. Simple to run behind a proxy and enough for one-way updates |
| Long work | Agent runs are started with a `POST` that returns a run ID; progress arrives as events, and the run's markdown file holds the full record |
| Teammate access | An MCP endpoint over the same API, so IDE agents and teammates can read and act on factory records with the same permissions as a person |
| Errors | RFC 9457 problem details |
| Server | Native Node.js, no UI framework; any npm package allowed (for example a small HTTP router and a YAML parser) |

## Clients

Both clients are thin: all logic and all data live behind the API. Their user interfaces are plain web components and ES modules, with no React or other UI framework, sharing one component library and one set of design tokens so the factory looks the same in both.

### Chrome extension

For product managers, designers, architects, testers, approvers and Ops: anyone who works mostly in the browser.

- Built on Manifest V3 with a **side panel** as the main surface, so the factory sits beside whatever the person is looking at.
- **Context awareness:** on a Jira issue, a Bitbucket pull request or a Target Process card, the side panel shows the factory record linked to it (story, approvals, Commons thread, teammate activity).
- Full studio views for roadmap, approvals inbox, Commons and teammate management open in an extension page.
- Notifications for approvals waiting, blockers and replies to the person.
- Runs in Microsoft Edge as well, since Edge accepts Chrome extensions, which matters for the corporate edition.

### VS Code extension

For application architects, engineers, testers and DevOps engineers: anyone who works mostly in code.

- **Tree views** for my work items, tasks, pull requests waiting for review, teammates and Commons channels.
- **Commands** to pick up a task, hand a task to a coding teammate, take a task back, open the technical design, and post to the Commons.
- **Webviews** built from the same web components for richer screens (run detail, approvals).
- Opens factory records as markdown in the editor through a virtual file system backed by the API, so people edit specs and designs as text while the API still checks revisions and permissions.
- Pairs with coding teammates on the task's branch in the local repository (BLD-COD-05).

### Shared code, context keys and sign-in (built in K07)

- Both clients use one library, `apps/kombuisco-client/`, and the K01 components; `npm run clients:sync` copies both into
  each extension, since an extension cannot load files from outside its folder. A test fails when a copy differs.
- A work item names the items it is linked to in other systems in its `external` list (`DEL-311`,
  `bitbucket:acme/checkout-web#42`, `tp:1234`); `GET /v1/work-items?external=<key>` finds it. Only the key leaves the page.
- The Chrome extension uses the person's KombuisCo session cookie; the VS Code extension signs in through `/v1/auth/session`
  and keeps its token in SecretStorage. Neither holds a secret.

## Authentication and access

Two editions share one code base; `settings/auth.yaml` chooses which identity provider is on.

| Edition | Identity provider | Who it suits | Restriction |
| --- | --- | --- | --- |
| Standard | Google (OAuth 2.0 with OpenID Connect) | Small teams and Google Workspace organisations | Allowed Google Workspace domains listed in `auth.yaml` (the `hd` claim) |
| Corporate | Microsoft Entra ID (OpenID Connect) | Enterprises on Microsoft 365 | One tenant; access through Entra groups or app roles; conditional access and MFA stay with Entra |

**Sign-in flow.** Both clients use the authorisation code flow with PKCE. The Chrome extension uses `chrome.identity.launchWebAuthFlow`; the VS Code extension uses VS Code's authentication provider API (its built-in Microsoft provider for Entra ID, and a small Google provider). The client sends the identity provider's ID token to `/v1/auth/session`. The API validates it (issuer, audience, signature, expiry, domain or tenant) and returns a short-lived factory access token and a refresh token. The factory token carries the person's roles, so every API call is checked against `settings/access.yaml` without calling the identity provider again.

**Roles and approvers.** `access.yaml` maps people and groups (Google groups or Entra groups) to roles such as Product Owner, Architect, Engineer, Tester, DevOps, Approver and Admin. Approvers for each handover and go-live are named in each work item's front matter, as the design requires, and must hold the Approver role.

**Teammates and services.** AI teammates and integration services do not sign in as people. Each gets its own service identity with scoped, short-lived credentials issued by the factory, so audit logs always show which teammate or service acted. Teammates can never hold Approver or Admin roles.

**Secrets.** Client secrets for Google and Entra, and credentials for Jira, Bitbucket and Target Process, are never stored in the YAML settings. Settings refer to them by name, and the values come from the Secrets Vault (or environment variables in a small installation).

> **Built in K03 (2026-12-06, waiting for review).** In `src/kombuisco/identity/`, with no new dependency. Besides the ID
> token, `/v1/auth/session` also takes the code with its PKCE verifier and exchanges it on the server, so an extension never
> needs the client secret (K03-1). What each role may do is fixed in code, not in `access.yaml` (K03-5). The web portal
> keeps its own sign-in for now, and its session gets its `/v1` roles from `access.yaml` too (K03-7). The Commons needs
> no role: every person may read and post in it (CHG-020). While the factory names no Admin, the host's Owners become
> its Admins (BUG-006). Integration
> services sign in with client credentials at `/v1/auth/token` (K03-9). Decisions K03-1 to K03-13 are in
> `.claude/specs/kombuisco-03-identity-and-access/design.md`.

## Integration services

Each master data system has its own integration service: a separate Node.js process with its own credentials, deployable and restartable on its own. The core never calls these systems; the services work only through the factory folder.

| Service | Syncs | Inbound (system to files) | Outbound (files to system) |
| --- | --- | --- | --- |
| Jira sync | Epics, stories, tasks, defects, status, comments | Webhooks, with polling as a fallback | Watches changed records and pushes fields and status |
| Bitbucket sync | Repositories, branches, pull requests, reviews, builds, code records | Webhooks for PRs, pushes and builds | Opens and updates PRs that teammates prepared; posts gate results |
| Target Process sync | Portfolio epics, features, user stories, releases | Webhooks or polling | Pushes fields and status |

**How a sync works.** Each service keeps a links file (`integrations/<system>/links.md`) that maps factory IDs to the system's keys and records the last revision synced on each side. Inbound changes are written to the markdown records through the shared store library, which bumps the revision and lets the core's file watcher pick them up. Outbound changes are found by watching the folder for records whose revision is newer than the last one sent.

**Conflicts.** When both sides changed the same field, the service's merge teammate merges where it is confident (for example a status that only moved forward, or non-overlapping text edits). When it is unsure, it writes a conflict file under `integrations/<system>/conflicts/` and posts a Question in the work item's Commons channel, so a person decides. This is the two-way sync with intelligent merge that Stevie confirmed earlier.

**Field ownership.** Each service's YAML mapping says which side owns each field (for example, the factory owns acceptance criteria and approvals; Jira can own sprint and assignee). Owned fields are never overwritten from the other side, which removes most conflicts before they happen.

**Isolation.** If a service is down, the factory keeps working; changes queue up as unsynced revisions and go out when the service is back.

## Conflicts with the existing code and earlier design

The [code review of the AI Factory folder](https://claude.ai/artifact/YPaGj9Xkd3LNxtghVvVgJs) found a working implementation that already matches APP-1 (no database; markdown and YAML under `data/`). Several parts of it, and of our earlier design, conflict with the new decisions.

| # | Topic | New decision | Existing code | Earlier design docs | Recommendation |
| --- | --- | --- | --- | --- | --- |
| 1 | Clients | Chrome and VS Code extensions (APP-3) | A browser web portal (host frame with 8 apps), plus an Electron window, an Edge extension and a Microsoft Teams app | Web portal, CLI, public API, IDE and chat | Decide whether the web portal is retired or kept for admin. Rebuild the Edge extension as the Chrome extension (one MV3 build covers both) and add a VS Code extension |
| 2 | Target Process | In scope, synced by its own service (APP-6) | Dropped from scope on 2026-10-11 | In scope | Treat as back in scope, and add a Target Process sync service |
| 3 | Where sync runs | Separate integration services (APP-6) | Jira and Bitbucket integration inside the host process | Sync Engine inside the platform foundation | Move sync out of the host into its own processes that work through the folder |
| 4 | Sync direction | Two-way with intelligent merge (earlier decision) | Mostly read-only; forward-only writes; Jira owns status | Two-way with merge agent | Implement inbound writes, field ownership and the merge teammate in the new services |
| 5 | Sign-in | Google, or Entra ID for corporate (APP-4) | Entra, Google and local sign-in | Identity service, provider not chosen | Keep local sign-in only for development, or remove it |
| 6 | Index | No database (APP-1) | File store with no database | Index and Run State on SQLite, plus vector search | Replace SQLite with the in-memory index and run files described above |
| 7 | Code forge | Bitbucket (APP-6) | Forge adapter built for GitHub | Bitbucket (BD-D1) | Add a Bitbucket adapter; keep GitHub only if wanted |
| 8 | API first | The platform is primarily an API (APP-2) | Express routes serving the portal; not documented as a public contract | Public API as one of four access channels | Write the OpenAPI 3.1 contract from the existing routes and make the extensions use only it |
| 9 | Live updates | API with thin clients | socket.io for chat and live views | Not specified | Keep socket.io or move to server-sent events; either works through the API |

The review also lists rules the code follows that our docs leave out (for example AI models reached only through Bedrock, Vertex or Azure, and approvals from Teams cards). Those are not changed by this document, but item 1 affects the Teams app.

## Open questions

1. **Web portal:** retire it, or keep it for administration and for people who cannot install extensions?
2. **Other clients:** keep the Microsoft Teams app (approvals from Teams cards) and the Electron window, or drop them?
3. **Target Process:** confirm it is back in scope, since the code dropped it on 2026-10-11.
4. **Folder location:** local disk on the factory server, or a shared network drive so several core instances and the integration services can run on different machines?
5. **People editing files directly:** may people (or a mounted VS Code workspace) edit the folder outside the API? If yes, the file watcher must treat those edits like API changes, without revision checks.
6. **Both editions at once:** should one installation be able to accept Google and Entra ID sign-ins together, for example for partners?
7. **Live updates:** server-sent events (proposed) or keep socket.io from the existing code?
8. **Customer-facing ideas portal:** Product Studio follows Aha! and Productboard, which both offer a public ideas portal for customers. Customers will not install an extension, so this needs a small public web page served by the API, or it is dropped.


## Decisions of 2026-12-08 (gap review)

The owner answered the design gap review on 2026-12-08 (`.claude/steering/design/gap.md` §16). These decisions are the target for this document; where an earlier section above says otherwise, this section wins. The phase that builds each part is in `.claude/specs/kombuisco-roadmap.md` (K06 to K20).

- **One Chrome extension** (decided). One MV3 build with one side panel, extended per studio: the side panel shows the studio's queue and a context card for the page. Five extensions are not built. Edge runs the same build.
- **Sign-in order** (decided): local sign-in first, then Google. Microsoft Entra ID comes later for the corporate edition. The Console shows the edition and sign-in provider from `settings/auth.yaml`.
- **Integrations in scope** (decided; supersedes rows 2 and 4 of the conflicts table): Jira, Bitbucket, Target Process and Figma each have an integration service. Each writes only under `system/kombuisco/integrations/<system>/` (`links.md`, `conflicts/`). Jira and Target Process sync are in the first build, with field ownership and the merge teammate, as this document describes.
- **Merging** (decided): people may merge a pull request through the write gate. Teammates and services never merge. The merge write is built in K12.
- **Public ideas portal** (decided): customers use a public page with no sign-in (K10).
- **Screens read from the data folder** (decided): no screen hardcodes records or sample content; folders are initialised from the seed.
