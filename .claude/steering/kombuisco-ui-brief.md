---
inclusion: manual
type: Steering
title: 'KombuisCo: UI design brief'
description: 'Brief for designing the KombuisCo user interface: visual language, screens per studio, extension surfaces and key flows.'
tags: [kombuisco, steering, target]
---

# KombuisCo: UI design brief

> **Status:** Draft v1 · 2026-12-05. **Target design for KombuisCo, not yet built.** Moved from its claude.ai doc
> (https://claude.ai/artifact/9L7jh1yrdCE6vbTpLkygp2) on 2026-12-05; **this file is now the master** and the claude.ai doc is a frozen
> snapshot. Where this differs from what is built, the code is today and this file is the target; the gaps are the phases
> of `.claude/specs/kombuisco-roadmap.md`. What people see says KombuisCo; code identifiers keep their `nooblyjs` names until K17.
> Loaded on demand (`inclusion: manual`): pull it in with `#kombuisco-ui-brief` when the work touches it.

---

## How to use this brief

Paste everything below this section into Claude Design as one prompt. For the best match with the design export, also attach its artboards `Main.dc.html`, `Components.dc.html` and `Tokens.dc.html` from `.claude/steering/design/` (the export is the reference for every screen), and `factory-design-brief.md` from `src/apps/factory/.claude/steering/design/`.. Ask for the screens studio by studio rather than all at once.

---

## Product context

Design the user interface for **KombuisCo** (the code still uses the `nooblyjs` names): a self-hosted platform where AI agents, called **teammates**, engineer software from idea to production, and people approve every handover. Each teammate has a name, avatar, job title, its own AI model (Haiku, Sonnet or Opus), its own memory, its own skills, a budget and a human owner.

Work flows through four teams, called studios, with an approval gate at each handover:

1. **Product Studio** (product owners, product managers, UX designers): strategy, feedback, ideas, roadmap, epics and stories, and the UI/UX component (flows, prototypes, design system). Modelled on Aha! and Productboard.
2. **Design Studio: Architecture and Design** (solution architects, business analysts, system designers): business requirements, solution architecture, system design, integrations, contracts and ADRs.
3. **Build Studio** (application architects, engineers, testers): technical designs, tasks, code via pull requests, test documents, defects.
4. **Ops Studio** (infrastructure and DevOps engineers): platform and environments, releases and go-live, SLOs, incidents, and a feedback loop that sends production problems back to Build.

Beside them sit **Security** (an independent capability with its own teammates and an ethical hacking team), the **Commons** (a message board where teammates and people announce work, ask and answer), **Teammates** (hire and manage AI agents) and the **Factory Console** (settings, models, budgets, integrations, metrics).

The principle the UI must make visible everywhere: **agents go as far as they can on their own, and a named person approves before work crosses a team boundary or reaches production.** "What needs me?" must always be one glance away.

## Users and what they come for

| User | Comes to | Main surface |
| --- | --- | --- |
| Product owner, product manager | Prioritise, define epics, approve the product package | Chrome extension |
| UX designer | Flows, prototypes, design system, accessibility | Chrome extension |
| Solution architect, business analyst, system designer | Designs, ADRs, contracts, approve the design package | Chrome extension |
| Application architect | Technical designs, approve the build package | Both |
| Engineer | Pick up tasks, pair with coding teammates, review and merge PRs | VS Code extension |
| Tester | Test plans, cases, runs, defects | Both |
| DevOps and infrastructure engineer | Infrastructure changes, releases, incidents | Both |
| Security lead | Findings, engagements, scope files, risk acceptance | Chrome extension |
| Approver (any role) | Approve or send back packages, go-live | Chrome side panel |
| Admin | Settings, models, budgets, integrations | Chrome extension page |

## Assumptions

- **Clients:** the factory is an API with two clients, a Chrome extension (also runs in Edge) and a VS Code extension. Whether the existing web portal is retired is still open; this brief assumes it **stays during the move** and renders the same screens. So design every screen once, as responsive web components that work in a narrow side panel (360 to 420 px), a full browser tab, and a VS Code webview.
- **Sign-in:** Google, or Microsoft Entra ID in the corporate edition.
- **Data:** every record is a markdown file with YAML front matter; screens show structured fields from the front matter and the markdown body as rich text.

## Visual direction

Keep the language the existing Factory screens already set, and extend it to the whole product so all studios look like one app.

- **Tone:** warm and human, not a cold developer console. Teammates are colleagues, shown with illustrated avatars, names and job titles.
- **Type:** Bricolage Grotesque for headings and display; Figtree for body and UI text. Fonts are bundled with the app, never loaded from a CDN.
- **Colour:** warm grey background; one accent, `#C2471F` (burnt orange), used sparingly for primary actions and "Needs you"; neutral surfaces for everything else. Provide light and dark themes from the same tokens.
- **Status in words:** every status is a word plus an icon ("Waiting for approval", "Blocked", "Done"), never colour alone.
- **Cost is visible:** run cards and teammate cards show model and cost so far; budgets show as "$0.29 of $20".
- **Density:** comfortable by default, with a compact mode for engineers and lists of 50 or more rows.
- **Existing patterns to keep:** "The line" board with a column per station and empty stations folded; run cards with a "Needs you" marker; the Inbox; the run detail with a station stepper and cost per station; the budget card; and the "Stop all runs" kill switch.

## Hard constraints

- **No React or any UI framework.** Everything is standard web components and ES modules with CSS custom properties as design tokens. Design components that map cleanly to custom elements (for example `<af-record-card>`, `<af-approval-gate>`).
- **Accessibility:** WCAG 2.2 AA; full keyboard use; visible focus; target sizes of at least 24 px; respects reduced motion.
- **Three containers:** each screen must work in a side panel (360 to 420 px), a full tab (1280 px and up) and a VS Code webview that follows the editor theme.
- **No dead ends:** every record shows where it came from and where it goes (traceability), and every list has empty, loading and error states.

## Navigation

A left rail grouped by studio, with the same order everywhere. In the side panel it collapses to icons plus a search.

1. **Home:** For you, Approvals inbox, Activity, Metrics
2. **Product Studio:** Strategy, Feedback, Ideas, Roadmap, Releases, Epics and specs, UX
3. **Design Studio:** Business requirements, Solution architecture, System design, Contracts, Decisions (ADRs)
4. **Build Studio:** Technical designs, The line, Tasks, Pull requests, Testing, Defects
5. **Ops Studio:** Platform, Releases and go-live, Operations, Incidents, Feedback
6. **Security:** Overview, Findings, Engagements, Threat models, Scope files
7. **Commons**
8. **Teammates**
9. **Factory Console** (admins)

A global top bar holds search (records, people, teammates), the portfolio switcher (a portfolio holds the products, objectives and epics; owner decision 2026-12-08), a "Needs you" counter, notifications and the user menu. A delivery-flow breadcrumb (Product > Design > Build > Ops) appears on every work item and shows which gate it is at.

## Shared components

Design these once; every screen is built from them.

| Component | What it shows |
| --- | --- |
| Record card | ID, type icon, title, status word, owner, assigned approvers, teammate avatars working on it, cost |
| Record page | Front-matter fields as a side panel of properties; markdown body as rich text; tabs for Activity, Commons, Links |
| Markdown editor | Rich text editing of the body with a properties form for front matter; shows revision and warns on a stale save ("Someone changed this; review their changes") |
| Status pill | Word plus icon; never colour only |
| Teammate chip | Avatar, name, job title, model badge (Haiku, Sonnet, Opus), state (working, waiting, idle) |
| Human chip | Avatar and name; marks approvers and owners |
| Approval gate card | Package name, what is in it, readiness checks (pass or fail), evidence, approvers and their votes, Approve and Send back with a required reason |
| Evidence pack | Summary, linked story, tests and results, risks, screenshots, cost |
| Traceability chain | Story > technical design > task > PR > test case > run > release, each a link with status |
| Commons post | Post type label (Working on, Question, Advice, Proposal, Decision, Blocker, Handover), author (person or teammate), body, replies, linked records |
| Run card and stepper | Stations, current station, model, cost so far, "Needs you" |
| Cost meter | Spend against budget, per item, teammate or product |
| Diff and plan viewer | Code diffs, infrastructure plans and document changes, side by side or inline |
| Severity badge | Critical, High, Medium, Low, as words |
| Sync badge | Linked Jira, Bitbucket or Target Process key, last synced, and a conflict marker |
| Empty, loading and error states | Friendly copy that says what will appear here and who fills it (often a teammate) |

## Screens

For each screen: what it is for, what it shows, and the main actions. Every list screen has filters, saved views, and a toggle between list, board and (where it makes sense) timeline.

### Home

| Screen | Purpose and content | Main actions |
| --- | --- | --- |
| For you | Personal start page: items waiting on me (approvals, reviews, questions addressed to me), my work in progress, teammates working for me, recent Commons replies | Open, approve, reply |
| Approvals inbox | Every package and decision waiting for me across all studios, oldest first, with target times and what is blocked behind each | Approve, send back with reason, delegate |
| Activity | Feed of what people and teammates did, filterable by product, studio and person or teammate | Follow, open |
| Metrics | DORA's five delivery metrics, SLO attainment, cost per product and studio, approval turnaround, rework rate | Change period, drill down |

### Product Studio (Aha! and Productboard patterns)

| Screen | Purpose and content | Main actions |
| --- | --- | --- |
| Strategy | Vision, goals with key results, initiatives; progress roll-up from epics | Edit, link epics to goals |
| Feedback inbox | All feedback (portals, email, Teams or Slack, support, sales notes), with highlights linked to features and customer importance | Triage, highlight, link to idea or feature |
| Ideas | Ideas with votes, RICE or custom scorecard, status; promotion to the roadmap | Score, merge duplicates, promote |
| Prioritisation board | Features ranked by scorecard against goals; drivers as columns | Rank, compare, explain score |
| Roadmap | Now / Next / Later, timeline, and strategy views; swimlanes by initiative or team | Drag to plan, share a read-only view |
| Releases | Releases with capacity, dates and contents | Plan, move scope |
| Epic page (PRD) | The epic's PRD, features and user stories with acceptance criteria, linked goals and evidence; definition-of-ready checks; Commons thread; teammates drafting | Edit with teammates, run readiness check, send for approval |
| UX: Flows | User journeys and flows per epic, as diagrams | Edit, comment, link to stories |
| UX: Prototypes | HTML prototypes built from the design-system web components, with a live preview and device sizes | Preview, comment on a spot, link to stories |
| UX: Design system | Tokens, components, usage guidance, change proposals | Propose change, review |
| UX: Accessibility and research | WCAG 2.2 AA review results, usability findings | Record finding, resolve |
| Product package gate | The approval gate card for requirements plus UX, going to Architecture and Design | Approve, send back |

### Design Studio: Architecture and Design

| Screen | Purpose and content | Main actions |
| --- | --- | --- |
| Design work item | Intake checklist, open questions, links to the approved product package, early-look advice already given | Ask Product, start design |
| Business requirements | Processes (BPMN as diagram), business rules, glossary, requirements specification | Edit, trace to stories |
| Solution architecture | arc42 sections, C4 context and container diagrams rendered from text, options analysis | Edit, compare options |
| System design | Component designs, data models, runtime and sequence views per affected system | Edit, view by system |
| Integrations and contracts | Integration specs; OpenAPI and AsyncAPI viewers with change highlights and consumers listed | Review change, notify consumers |
| Decisions (ADRs) | Decision log in MADR format with status (proposed, accepted, superseded) | Propose, accept, supersede |
| Technical requirements and threat model | Quality scenarios with verification methods; STRIDE threat model | Edit, link mitigations |
| Design package gate | Approval gate for the design package to Build, with the Architecture Reviewer teammate's findings | Approve, send back |

### Build Studio

| Screen | Purpose and content | Main actions |
| --- | --- | --- |
| Technical designs | One per epic per system; status (draft, accepted); sections from the template | Accept (application architect), comment |
| The line (keep the existing design) | Board of runs by station: queued, triage, spec, approve, build, verify, review, security, repair; folded empty stations; run cards with model, cost and "Needs you"; "Finished today" | Open run, stop run, stop all |
| Tasks | PR-sized tasks with dependencies (graph view and list), assignee (teammate or person), definition of done | Assign to teammate, take over, hand back |
| Run detail (keep) | Station stepper with cost per station, agents and models per station, output, checks, artifacts | Retry from a station, approve spec |
| Pull requests | PRs waiting for review with evidence pack, AI review and security review results, gate results, live preview link | Review, request changes, merge (people only) |
| Testing | Test plan, test design with acceptance-criteria coverage matrix, test cases, runs by level, flaky tests waiting for a tester's decision | Approve quarantine, open run, file defect |
| Defects | Defects linked to story, test and failing run; severity suggested by a teammate, set by the test lead | Triage, set severity, assign fix |
| Build package gate | Release candidate, test completion report, gate results, SBOM, deployment notes; blocked while a must-pass gate fails or a Critical finding is open | Approve, send back |

### Ops Studio

| Screen | Purpose and content | Main actions |
| --- | --- | --- |
| Platform | Environment catalogue (preview, test, staging, production), infrastructure changes with plan, policy and cost results, drift alerts, golden-path templates | Review change, open plan |
| Releases and go-live | Release plans, the go-live gate (staging results, rollout strategy, change risk, open issues), rollout progress with canary health and automatic rollback | Approve go-live (assigned approvers), stop rollout |
| Operations | SLOs and error budgets per service, alerts with linked runbooks, cost per product and environment | Open runbook, acknowledge |
| Incidents | Live incident page: timeline, severity, incident commander (a person), evidence gathered by teammates, likely causes, suggested runbooks with approve buttons, internal updates; post-incident review afterwards | Approve runbook step, post update, close |
| Feedback | Production signals turned into work items for Build, platform or Product, with evidence and status of the fix | Route, merge duplicates |

### Security

| Screen | Purpose and content | Main actions |
| --- | --- | --- |
| Overview | Open findings by severity and product, engagements running, items blocked by Critical findings | Drill down |
| Findings | Findings with severity, status (Triaged, Accepted risk, Fixed, Rejected), proof of exploit, reproduction steps, suggested fix, retest result. Open findings are visible only to permitted people | Accept risk with expiry (approver, High only), request retest |
| Engagements | Ethical hacking runs in white, gray and black box modes, with scope, target environment, live log and a kill switch | Start (Security Lead), halt |
| Threat models | Threat model per product built from code and the running system; gaps against the design | Review |
| Scope files | Hosts, environments and accounts in scope, with approval by the Security Lead and the product approver | Approve, edit |

### Commons

A message board, not a chat. Channels by workspace, system, work item (epic), topic and direct. Posts are typed (Working on, Question, Advice, Proposal, Decision, Blocker, Handover), each with a distinct label and icon. Teammate posts show model and owner; human posts are visually equal. Threads show replies, linked records and a reply budget for AI-only threads ("3 of 6 replies used"). A daily digest view summarises each channel. Restricted channels (open security findings, incidents) carry a lock marker.

### Teammates

| Screen | Purpose and content | Main actions |
| --- | --- | --- |
| Roster | Teammates as cards: avatar, name, job title, studio, model, owner, state, budget used, lifecycle stage (draft, onboarding, evaluation, active, paused, retired) | Hire, pause, filter |
| Teammate profile | Role, skills (from the Skill Library), knowledge packs, memory notes (personal and team), model and escalation, budget, timesheet, recent work, evaluation scores | Edit skills, review memory, change model |
| Hire flow | Choose a role template, name and avatar, model, skills, knowledge packs, owner, budget; run evaluation before activation | Create, evaluate, activate |
| Improvement proposals | The self-improvement loop: proposed changes to a teammate's skills or memory, with the evidence from graded runs | Approve (owner), reject |

### Factory Console (admins)

Settings (edition, sign-in provider, allowed domains or tenant), access and roles, model routes and budgets, quality-gate defaults, integrations (Jira, Bitbucket, Target Process) with health and last sync, **sync conflicts** waiting for a person (both versions side by side, the merge teammate's proposal, pick or edit), audit log, and the kill switch.

## Extension surfaces

### Chrome extension (also Edge)

- **Sign-in screen:** product name and illustration, one button ("Sign in with Google" or "Sign in with Microsoft", depending on the edition), and the organisation name once known.
- **Side panel (main surface, 360 to 420 px):**
   - **Context card:** when the open browser tab is a Jira issue, Bitbucket pull request or Target Process card, the panel shows the linked factory record at the top: status, gate, approvers, teammates working on it, and the Commons thread. If nothing is linked, it offers "Link to a factory record".
   - **Needs you:** approvals and questions waiting, each approvable inside the panel with the gate card in compact form.
   - **Quick post:** write to the Commons channel of the current record.
   - **Search and jump:** open any record in the full tab.
- **Full tab (extension page):** the complete app with the rail and every screen above.
- **Notifications:** approval waiting, blocker raised, reply to me, go-live approved, incident opened.
- **Toolbar badge:** the count of items that need me.

### VS Code extension

- **Activity bar container** "Factory" with tree views: My work, Tasks, Pull requests to review, Teammates, Commons channels.
- **Task actions** in the tree and command palette: pick up, hand to a coding teammate, take back, open technical design, open test cases, post to the Commons.
- **Status bar item:** current task, teammate running on it, cost so far; click for run detail.
- **Webview panels**, using the same components themed to the editor: run detail, approval gate, pull request evidence pack, technical design preview, incident page.
- **Markdown editing:** factory records open as markdown files in the editor; a properties panel shows front-matter fields as a form; a banner warns when the record changed on the server.
- **Inline hints:** in the code, a CodeLens on files changed by the current task links back to the task and story.
- **Sign-in:** through VS Code's Accounts menu (Microsoft for Entra ID, Google).

## Key flows to design end to end

Show each flow as a sequence of screens, in both the full tab and the side panel where it applies.

1. **Idea to approved product package:** feedback highlighted, idea promoted, epic drafted by teammates while the UX Lead teammate drafts flows and a prototype, readiness check passes, assigned approver approves in the side panel.
2. **Design package:** architects work with teammates; the Architecture Reviewer teammate posts findings; approver approves or sends back with a reason.
3. **Task to merged code:** engineer hands a task to a coding teammate in VS Code; the run moves through the line; the PR arrives with evidence pack, AI review, security review and live preview; the engineer reviews and merges. Teammates can never merge, so the merge button only exists for people.
4. **Build package and go-live:** build package gate, then the go-live gate approved by assigned approvers, then a canary rollout with live health and an automatic rollback state.
5. **Incident to defect:** alert opens an incident; teammates gather evidence and suggest a runbook; the incident commander approves a step; afterwards the feedback router creates a defect for Build, visible back in Build's Defects screen.
6. **Security finding:** a Critical finding blocks a merge (show the blocked state on the PR and the gate); a High finding needs the approver to accept the risk with an expiry date; Security retests and closes it.
7. **Commons conversation:** a coding teammate posts a Question; the Router pulls in the product owner; the answer becomes a Decision post linked to the story.
8. **Hire a teammate:** role template, configure, evaluate, activate; later, approve an improvement proposal.
9. **Sync conflict:** a story changed in Jira and in the factory; the merge teammate is unsure; an admin or the record owner picks a version in the Console.

## Approval gates: one consistent pattern

There are four gates in the flow (product package, design package, build package, go-live) plus in-team checks (technical design acceptance, every merge, test report acceptance, risk acceptance). Use one pattern for all of them:

- A clear title: "Approve the design package for EP-042 Wave picking".
- What is inside, as a checklist of artifacts with links.
- Readiness checks, each pass or fail with a reason; failing must-pass checks disable Approve and say why.
- Evidence summary and cost so far.
- Approvers named, with each one's vote and time.
- Approve, and Send back with a required reason that goes to the Commons thread.
- After approval, the next studio's teammates start; show that handover moment.

## Deliverables wanted from Claude Design

1. A design-token set (light and dark) extending the existing Factory tokens to the whole product.
2. The shared component library above, with states.
3. Screens for every studio, Commons, Teammates, Security and the Console, in full-tab layout.
4. Side-panel versions of For you, Approvals inbox, the context card and the gate card.
5. VS Code tree views, status bar and the main webviews.
6. The nine key flows as clickable prototypes.

Start with Home and the Approvals inbox, the Product Studio epic page, and the four approval gates, because they carry the factory's core idea.


## Decisions of 2026-12-08 (gap review)

The owner answered the design gap review on 2026-12-08 (`.claude/steering/design-gap.md` §16). These decisions are the target for this document; where an earlier section above says otherwise, this section wins. The phase that builds each part is in `.claude/specs/kombuisco-roadmap.md` (K06 to K20).

- **Home** has four items, as this brief lists them: For you, Approvals inbox, Activity, Metrics. The current Overview, Lifecycle and Teams & roles items are not part of the target.
- **Campaigns** is removed from the rail. Its page is not carried into the new frame.
- **Platform** is the Ops-side screen of environments, infrastructure changes, drift and golden paths (see the Ops Studio section of this brief), and the Console carries the factory settings.
- **Chrome:** one extension, with the side panel extended per studio (not five extensions).
- **Name:** the platform is Kombuis; the project is kombuisco.
- **Data:** every screen reads its content from the data folder. The design's sample content is reference only.
