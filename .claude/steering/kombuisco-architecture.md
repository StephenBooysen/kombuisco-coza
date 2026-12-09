---
inclusion: manual
type: Steering
title: 'KombuisCo: high-level component architecture'
description: 'Target architecture: four studios over one agent platform, decisions A1 to A8, services, agents and handover approvals.'
tags: [kombuisco, steering, target]
---

# KombuisCo: high-level component architecture

> **Status:** Draft v1 · 2026-12-05. **Target design for KombuisCo, not yet built.** Moved from its claude.ai doc
> (https://claude.ai/artifact/CdTRiSSBnHHRSdBXpcc7N7) on 2026-12-05; **this file is now the master** and the claude.ai doc is a frozen
> snapshot. Where this differs from what is built, the code is today and this file is the target; the gaps are the phases
> of `.claude/specs/kombuisco-roadmap.md`. What people see says KombuisCo; code identifiers keep their `nooblyjs` names until K17.
> Loaded on demand (`inclusion: manual`): pull it in with `#kombuisco-architecture` when the work touches it.

---

## Purpose and assumptions

The factory is four role workspaces (Product, Design, Build, Ops) on top of one shared agent platform. Agents do the work, people approve at stage gates, and every step produces a versioned artifact that the next stage consumes, so an idea can be traced all the way to a running release.

This document names the building blocks and how they fit together. It does not choose libraries, data schemas or a delivery plan yet.

Decisions and assumptions, marked A1 to A6 and referenced later. Four were confirmed by Stevie on 5 December 2026; the rest are still assumptions.

- **A1. Self-hosted (confirmed).** Each organisation runs the factory on its own infrastructure. There is no shared SaaS tenant.
- **A2. Hosted LLMs behind a gateway (assumption).** Claude is the primary model, reached through a provider-neutral gateway. Local models are optional.
- **A3. Markdown files are the system of record (confirmed).** Every artifact is a markdown file with front matter in a plain folder tree on the file system, not a Git repository. Separate integration services keep them in step with Target Process, Jira, Bitbucket and similar tools in both directions, merging conflicting edits intelligently and asking a person when it cannot. No version history is kept. Source code still lives in Git.
- **A4. API first, with extension clients (confirmed).** The platform is primarily an API. People use it through a Chrome extension and a VS Code extension, signing in with Google OAuth, or with Microsoft Entra ID in the corporate edition. Detail in [Application Architecture](kombuisco-application-architecture.md).
- **A5. Agents go as far as they can (confirmed).** Inside a team, agents chain their work without stopping for people. A human approves the artifact package before it is handed to the next team. Every approval, including production go-live, is made by the approver assigned to that work item.
- **A6. Native Node.js, no React (confirmed).** The server runs on Node.js and may use any npm package. The frontend uses standard web components and ES modules, with no React or similar UI framework.
- **A7. Security is independent (confirmed).** Security auditing is its own capability with its own teammates, memory and human owner, so it is not influenced by the design. It includes an ethical hacking team testing in white, gray and black box modes. Critical findings block a merge or go-live; High findings need the approver to accept the risk.
- **A8. No database, files only (confirmed).** Settings are YAML files and everything else is markdown with YAML front matter. The factory core talks only to the file system; separate integration services sync with Target Process, Jira and Bitbucket. Lookups use an in-memory index rebuilt from the files.

## Architecture principles

Seven principles shape every component below.

1. **Artifact-centric.** Every stage produces a typed, versioned artifact (PRD, story, ADR, API contract, pull request, test report, release) stored as a markdown file (A3). Artifacts link to each other, which gives end-to-end traceability for free.
2. **Agents run, people approve handovers (A5).** Agents keep working until their team's artifact package is complete. At each team handover, the approver assigned to the work item approves the package.
3. **One platform, four workspaces.** Each user group gets a workspace shaped to its job, but all four share the same flow engine, agents, artifacts and identity.
4. **Provider-neutral models.** No component calls an LLM directly. Everything goes through the Model Gateway, so models can be swapped, mixed and budgeted.
5. **Observable and replayable.** Every agent run records its prompts, context, tool calls, tokens, cost and outcome, and can be replayed for debugging and evaluation.
6. **Open standards at the edges.** MCP for agent tools, OpenAPI and AsyncAPI for contracts, OpenTelemetry for telemetry, OIDC for identity, plain markdown for artifacts.
7. **Native Node.js, no React (A6).** Node.js on the server, with any npm package allowed; web standards in the browser, with no React.

## Component overview

> *Diagram in the original doc: component architecture · 6 layers, 24 components.*

The four workspaces never call each other: they meet in the Delivery Flow Engine, which hands work to the agent platform. Outside systems are reached only through the Tool Gateway, Model Gateway and the separate integration services, so every outbound call is governed, logged and costed. The Artifact Store is highlighted because its markdown files are the system of record.

## Role workspaces

Each user group gets one workspace. A workspace is a UI and a set of agents over the shared platform; it owns the artifacts its group is accountable for and hands them to the next workspace through the Delivery Flow Engine.

| Workspace | Users | Core capabilities | Artifacts it owns |
| --- | --- | --- | --- |
| **Product Studio** | Product owners, product managers, UI/UX designers | Idea intake and triage, discovery research, PRD drafting, epics and stories with acceptance criteria, prioritisation, roadmap, release notes; UI/UX component: user flows, wireframes, HTML prototypes, design system, accessibility and usability reviews | Vision, PRD, epics, user stories, acceptance criteria, roadmap, user flows, prototypes, design tokens |
| **Design Studio** | Solution architects, business analysts, system designers | Business requirements, solution options, C4 diagrams, ADRs, API and event contracts, data models, integrations, non-functional requirements, threat models | Business requirements, solution design, ADRs, OpenAPI/AsyncAPI specs, data models, NFRs |
| **Build Studio** | Application architects, developers, testers | Breaking a design into tasks, agent coding in isolated sandboxes, code review, test generation and execution, quality gates, pull request management | Tasks, branches, pull requests, test plans, test and coverage reports |
| **Ops Studio** | Infrastructure engineers, DevOps engineers | Infrastructure as code, CI/CD pipeline generation, environment provisioning, release orchestration, monitoring, incident triage, cloud cost | IaC modules, pipelines, environments, release records, runbooks, incident reports |

A fifth surface, the **Factory Console**, administers the platform itself: agent definitions, policies, model budgets, integrations and users. It is an assumption that this sits with a platform owner rather than one of the four groups.

Detailed requirements per workspace: [Product Studio: Product Management Requirements](kombuisco-product-studio.md), modelled on Aha! and Productboard; [Product Studio: UI/UX Component](kombuisco-product-studio-ux.md); [Design Studio: Architecture and Design Capability](kombuisco-design-studio.md); [Build Studio: Build Capability](kombuisco-build-studio.md); [Ops Studio: Infrastructure and DevOps Capability](kombuisco-ops-studio.md). The AI teammates model is in [AI Teammates: Design](kombuisco-teammates.md).

## Shared platform services

Fifteen services sit under the workspaces in three groups: the flow backbone, the agent platform, and the foundation. Workspaces never talk to each other directly; they meet in the Delivery Flow Engine and the Artifact Store.

### Flow backbone

| Service | Responsibility | Key design points |
| --- | --- | --- |
| **Delivery Flow Engine** | Moves work items through the four teams and enforces the approval at each handover (A5) | Event-sourced state machine per work item; inside a team, agents advance work automatically; a handover opens only when the work item's assigned approver approves the artifact package; maintains the traceability graph from story to release |

### Agent platform

| Service | Responsibility | Key design points |
| --- | --- | --- |
| **Agent Orchestrator** | Turns a work item into a plan of agent tasks and runs it | Plans as a task graph; durable, resumable runs with checkpoints; retries and timeouts; pauses for human input; hand-offs between agents; worker pool with concurrency limits |
| **Agent Registry** | Defines what agents exist and how they behave | Each agent is versioned config: role, instructions, allowed tools, model tier, context recipe, evaluation suite; new agents arrive as plugins |
| **Model Gateway** | The only path to LLMs (A2) | One API over Claude and other providers or local models; routing by task tier; prompt caching; streaming; fallbacks; token budgets and cost metering per run |
| **Knowledge Engine** | Gives each agent the right context | Indexes repositories, artifacts, docs and decisions; hybrid search (keyword, vector, code symbols); builds a context pack per task; keeps project memory and conventions |
| **Tool Gateway (MCP)** | The only path to outside systems | Exposes tools to agents over the Model Context Protocol; connectors for Git hosting, CI/CD, cloud and Figma; hands code and test runs to the Sandbox Runners |
| **Policy and Guardrails** | Decides what an agent may do | Per-agent permissions and budgets; approval rules; secret redaction; prompt-injection defences on fetched content; every decision written to the audit log |

A further agent-platform service, the **Commons**, is the shared message board where AI teammates announce work, ask and advise each other, and people join in. It is designed in [AI Teammates: Design](kombuisco-teammates.md), together with the Teammate Registry, Skill Library and Memory Service.

### Foundation

| Service | Responsibility | Key design points |
| --- | --- | --- |
| **Artifact Store** | Holds every artifact as markdown on the file system (A3) | One folder per product and work item; YAML front matter carries type, version, status, approver and links; a plain folder, not a Git repository, with no version history kept; human-readable and editable outside the factory |
| **Integration services** | Keeps outside tools in step with the markdown files | One separate process each for Target Process, Jira and Bitbucket, working only through the factory folder (A8); two-way: maps front matter to each tool's fields, pushes local changes out and pulls edits made in those tools back into the markdown; when both sides changed, a merge agent combines the edits intelligently and asks a person for help only when it cannot merge with confidence; triggered by change events and tool webhooks |
| **Index and Run State** | Fast lookup over the files plus the state of agent runs | No database (A8): an in-memory index built from the files at start-up and kept current by a file watcher; BM25 keyword search; agent runs as one markdown file each; embeddings, if needed, stored as files |
| **Event Bus** | Connects everything asynchronously | Domain events such as artifact.versioned, handover.approved and run.completed drive orchestration, sync and notifications |
| **Sandbox Runners** | Run agent-written code and tests safely | One container per run, with the Node.js permission model inside; no network or secrets unless policy grants them |
| **Identity and Access** | Who can see and do what | Users, teams and roles from settings YAML; sign-in with Google OAuth, or Microsoft Entra ID in the corporate edition; agents and integration services get scoped, short-lived tokens |
| **Secrets Vault** | Keeps credentials out of code and prompts | Provider keys, repository and tracker tokens, cloud credentials; injected into tool calls at execution time, never shown to a model |
| **Observability and Cost** | Shows what happened and what it cost | OpenTelemetry traces for every agent run (prompts, tool calls, tokens, latency); logs; metrics; cost per work item; evaluation scores; run replay |

## Security capability

Security sits beside the four teams, not inside any of them, and reports findings straight to each work item's approver. It builds its own threat model from the code and the running system, keeps private memory, and retests every fix itself. Full design: [Features We Lack vs Other Software Factories](kombuisco-security-and-gaps.md), section Security capability.

| Part | What it does | Uses |
| --- | --- | --- |
| Code auditing | Reviews every change and runs scheduled full audits (STRIDE, OWASP Top 10, OWASP LLM Top 10, npm supply chain), proving each finding before reporting it | Sandbox Runners, Knowledge Engine (read-only), Event Bus |
| Ethical hacking team | White box (full knowledge), gray box (user account only) and black box (address only) testing against in-scope preview and staging targets, under a signed scope file | Locked-down attack sandboxes with egress only to in-scope hosts; kill switch; audit log |
| Findings and gates | Rates Critical to Low, sends work items with reproduction steps to Build, blocks Critical at merge and go-live, records risk acceptance for High | Delivery Flow Engine gates, Artifact Store, restricted Commons channel |

## Factory Improvement loop

The factory grades a sample of agent runs against rubric scorers, and an improvement agent batches failures, finds root causes in run traces and proposes rewrites of teammates' skills and settings. Each proposal is a markdown change request with evidence, approved by that teammate's human owner. Inputs are Observability traces, Registry evaluation suites and approval outcomes at every gate.

## Agent catalogue

A starting set of sixteen agents, four per workspace. All are entries in the Agent Registry, so the set can grow without platform changes. Inside a team the agents hand work to each other without waiting for people (A5); people step in only to approve a handover, or when an agent asks for a decision.

| Workspace | Agent | What it does |
| --- | --- | --- |
| Product | Discovery Analyst | Synthesises user research, market input and feedback into problem statements |
| Product | Product Writer | Drafts PRDs, epics, stories and acceptance criteria |
| Product | Backlog Planner | Splits, sizes and orders stories; flags dependencies |
| Product | Release Narrator | Writes release notes and stakeholder updates from shipped artifacts |
| Product (UI/UX) | UX Designer | Produces user flows, wireframes and HTML prototypes against the design system |
| Design | Solution Architect | Proposes solution options, C4 diagrams and ADRs |
| Design | Contract Designer | Writes OpenAPI and AsyncAPI contracts and data models |
| Design | Security Reviewer | Builds the threat model and checks designs against NFRs |
| Build | Tech Lead | Breaks the approved design into tasks with clear done criteria |
| Build | Coder | Implements each task in a sandbox and opens a pull request |
| Build | Code Reviewer | Reviews pull requests for correctness, standards and design drift; sends findings back to the Coder |
| Build | Test Engineer | Generates and runs unit, integration and end-to-end tests; fixes CI failures |
| Ops | Infra Engineer | Writes and plans infrastructure as code |
| Ops | Pipeline Engineer | Generates and maintains CI/CD pipelines |
| Ops | Release Manager | Runs staged rollouts and rollbacks |
| Ops | SRE Agent | Watches telemetry, triages incidents, drafts runbooks and post-mortems |

### Handover approvals

Four approvals stand between idea and production. Each one approves a package of markdown artifacts, and only then does the next team's work start. Approvers are assigned per work item; the default role below is only a starting suggestion.

| Handover | Artifact package approved | Default approver role |
| --- | --- | --- |
| Product to Design | PRD, epics, stories with acceptance criteria, UX flows, prototypes and design-system changes | Product owner or product manager |
| Design to Build | Business requirements, solution design, ADRs, API contracts, NFRs, threat model | Solution architect |
| Build to Ops | Merged code, test and coverage reports, release candidate | Application architect |
| Ops to production | Release record, rollout and rollback plan | DevOps lead |

## End-to-end flow

> *Diagram in the original doc: delivery flow · 4 teams, 3 handover approvals, 1 feedback loop.*

A work item moves left to right through the Delivery Flow Engine. Inside each team, the Orchestrator chains that workspace's agents until the team's artifact package is complete, with no human stop in between (A5). Each package is a set of markdown files, kept in two-way sync with the team's tools. The work item's assigned approver releases the package to the next team, and an assigned approver also signs off production go-live. Ops telemetry and incidents come back to Product Studio as new ideas.

## Native Node.js approach

Every service runs on Node.js 26 LTS. Any npm package may be used except React and similar UI frameworks; the table gives the built-in starting point for each concern. Node.js moves to one major release a year from version 27 ([release schedule](https://nodejs.org/en/blog/announcements/evolving-the-nodejs-release-schedule)), so the platform should plan one runtime upgrade a year.

| Concern | Built-in Node.js choice |
| --- | --- |
| Factory API (A4) | node:http and node:http2 with a small in-house router; no web framework |
| Chrome and VS Code extension UIs (A4, A6) | Standard web components and ES modules in the extension side panel, pages and webviews; no React, no bundler; one shared component library and design system |
| Streaming agent output to the UI | Web Streams plus Server-Sent Events |
| Artifact files (A3) | node:fs/promises for reading and writing markdown; fs.watch to pick up edits made outside the factory; a small in-house front-matter parser |
| Index and run state | In-memory index rebuilt from the files at start-up; run state in markdown files; no database (A8) |
| Calling model providers | Official provider SDKs, such as the Anthropic SDK, and the official MCP SDK |
| Concurrency and isolation | worker_threads for CPU work; child_process for sandboxed tool runs; AbortController for cancellation |
| Agent tool sandboxing | The Node.js permission model (--permission) inside a container per run |
| Typing | TypeScript files run directly through Node.js type stripping; no build step for the backend |
| Testing | node:test, node:assert and built-in coverage |
| Configuration and dev loop | --env-file and --watch |
| CLI and self-hosted install | Single executable applications |
| Events and telemetry | EventEmitter and node:diagnostics_channel, exported as OpenTelemetry |

The deployable shape is a self-hosted modular monolith first (A1): one Node.js process per role (API, orchestrator workers, sandbox runners) built from one codebase, with service boundaries enforced by module interfaces. Services split out only when load or isolation demands it.

## Open questions and next steps

Ten decisions are settled: no React, any other npm package allowed (A6); self-hosted (A1); agents run until a handover approval by an assigned approver (A5); and markdown files in a plain folder, with no version history, synced both ways with outside tools and merged intelligently, are the system of record (A3). Five questions remain.

1. **Which models and where?** Primary provider, data residency, and whether self-hosted installs need local models (A2).
2. **Where does agent code run?** Docker containers or micro-VMs, and on what infrastructure in a self-hosted install.
3. **What does the factory build?** Node.js applications only, or any language and stack.
4. **Is semantic search needed?** With no database (A8), keyword search runs in memory; embeddings could be stored as files if semantic search proves necessary.
5. **What compliance applies?** Audit retention, SOC 2 or ISO 27001 controls, licence checks on generated code.

Suggested next steps:

- [x] Stevie confirms the core assumptions, sync behaviour and approvals (done 5 December 2026)
- [ ] Stevie answers the five remaining questions
- [ ] Define the markdown artifact format: folder layout, front matter fields, link syntax
- [ ] Define the sync mapping and merge rules for Target Process, Jira and Bitbucket
- [ ] Pick a thin first slice, for example Product Studio to Build Studio for one repository: story in, approved pull request out
- [ ] Detailed design of the Agent Orchestrator and the Delivery Flow Engine
- [ ] Create the repository and the module layout


## Decisions of 2026-12-08 (gap review)

The owner answered the design gap review on 2026-12-08 (`.claude/steering/design-gap.md` §16). These decisions are the target for this document; where an earlier section above says otherwise, this section wins. The phase that builds each part is in `.claude/specs/kombuisco-roadmap.md` (K06 to K20).

- **A4** is unchanged in substance. Sign-in is local first, then Google; Microsoft Entra ID comes later.
- **Integration services** are four: Jira, Bitbucket, Target Process and Figma. Each is a separate process working only through `system/kombuisco/integrations/<system>/` (A8).
- **Sandbox Runners** run on the local VM provided by the infrastructure accelerator (`nooblyjs-accl-infrastructure`), decided 2026-12-08. Data residency for model providers stays open (D9).
- **Merging** is allowed for people only, through the write gate (K12). Teammates never merge.
- **Findings** expire: a High risk accepted by an approver expires and must be accepted again when it lapses (D11, decided 2026-12-08).
