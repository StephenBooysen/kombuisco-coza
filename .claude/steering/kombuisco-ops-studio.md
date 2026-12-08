---
inclusion: manual
type: Steering
title: 'KombuisCo: Ops Studio (infrastructure and DevOps)'
description: 'Ops: platform, release and operate, with the feedback loop into Build; decisions OPS-D1 to OPS-D13, requirements and teammates.'
tags: [kombuisco, steering, target]
---

# KombuisCo: Ops Studio (infrastructure and DevOps)

> **Status:** Draft v1 · 2026-12-05. **Target design for KombuisCo, not yet built.** Moved from its claude.ai doc
> (https://claude.ai/artifact/C5KpLKJQcej6e6Ti8tsBNZ) on 2026-12-05; **this file is now the master** and the claude.ai doc is a frozen
> snapshot. Where this differs from what is built, the code is today and this file is the target; the gaps are the phases
> of `.claude/specs/kombuisco-roadmap.md`. What people see says KombuisCo; code identifiers keep their `nooblyjs` names until K17.
> Loaded on demand (`inclusion: manual`): pull it in with `#kombuisco-ops-studio` when the work touches it.

---

## Purpose and scope

Ops Studio is where infrastructure engineers and DevOps engineers build the platform software runs on, release what Build ships, and keep it healthy in production. It has three jobs:

- **Platform:** infrastructure as code, environments, CI/CD pipelines, secrets and observability, offered to Build as a paved road.
- **Release:** turn an approved build package into a production change through test and staging, with a go-live approval.
- **Operate and feed back:** monitor, respond to incidents, manage cost and capacity, and send bugs, incidents and findings back into the Build pipeline as defects and tasks.

**Input:** the approved build package from [Build Studio: Build Capability](kombuisco-build-studio.md): release candidate, test completion report, quality-gate results, SBOM, deployment notes, migrations and runbook inputs. Ops also takes infrastructure needs from the technical requirements in the Architecture and Design package.

**Output:** running software, plus release records, runbooks, incident reports and post-incident reviews, and a steady flow of defects, tasks and evidence back to Build and Product Studio.

> *Diagram in the original doc: ops flow · platform, release, operate, feedback loop to Build.*

Ops is the last team in the flow, but it is not the end. Production is where the factory learns: every incident, failed deployment, slow endpoint and cost spike becomes a work item that goes back to Build, and usage and reliability data goes back to Product Studio as evidence.

## Capability decisions

Thirteen proposed decisions shape Ops Studio. OPS-D2 (where people step in) and OPS-D9 (the feedback loop) matter most, because Ops is the only team whose teammates can touch production.

| ID | Question | Proposed decision | Why |
| --- | --- | --- | --- |
| OPS-D1 | How is infrastructure defined? | Everything as code: OpenTofu (Terraform-compatible) for cloud and on-premises resources, Helm or Kustomize for Kubernetes, pipelines as code. Infrastructure code lives in Bitbucket repositories, like application code (BD-D1); the markdown store holds an environment catalogue and a record per change | Repeatable, reviewable infrastructure. OpenTofu is open source under the Linux Foundation and works with existing Terraform modules |
| OPS-D2 | Where must a person step in? | An engineer reviews the plan and merges every infrastructure change; production changes are applied by the pipeline only after that merge. Go-live is approved by the work item's assigned approvers (confirmed by Stevie). During incidents a person is always the incident commander. Teammates never apply changes to production on their own | Ops is where mistakes reach customers. Agents prepare and check; people authorise |
| OPS-D3 | How are deployments driven? | GitOps: the desired state of each environment is in Git, and a reconciler (Argo CD or Flux) applies it on Kubernetes. Non-Kubernetes targets are deployed by pipeline from the same Git state | One source of truth, drift detected automatically, rollback is a revert |
| OPS-D4 | How does Build get pipelines? | Golden paths: Ops publishes pipeline and infrastructure templates per stack. Build teams start from a template and get quality gates, scans, SBOM and deployment for free | A paved road that makes the right way the easy way |
| OPS-D5 | Which environments? | Ephemeral preview environments per pull request where the stack allows, then shared test, staging (production-like) and production. All created from the same code | Fast feedback for Build; staging that predicts production |
| OPS-D6 | How are releases rolled out? | Progressive delivery: canary or blue-green with automatic rollback when service-level objectives degrade; feature flags separate deploy from release | Limits the blast radius of a bad release |
| OPS-D7 | How is production observed? | OpenTelemetry for traces, metrics and logs; service-level objectives per service, derived from the technical requirements; error budgets decide when to slow releases | Vendor-neutral signals, and reliability targets everyone agreed upstream |
| OPS-D8 | How are incidents handled? | Severity levels, a human incident commander, and teammates that triage, gather evidence, suggest likely causes and draft internal updates. Every Sev 1 and Sev 2 gets a blameless post-incident review | Faster diagnosis without handing control of production to an agent |
| OPS-D9 | How do problems get back to Build? | Every production signal (incident, failed deployment, SLO burn, error spike, vulnerability, cost anomaly) becomes a work item with evidence attached. Defects and tasks go to Build; usage and reliability insight goes to Product Studio as evidence. Duplicates are merged | This is the feedback loop Stevie asked for: Ops feeds bugs and issues straight into the Build pipeline |
| OPS-D10 | How are security and compliance enforced? | Policy as code (Open Policy Agent) on infrastructure plans and Kubernetes manifests, signed images (Sigstore), SBOM checks at deploy, secrets only from the Secrets Vault, CIS benchmarks for hosts and clusters | Rules checked by machines on every change, not in a review meeting |
| OPS-D11 | Where does software run? | Cloud-agnostic modules; the hosting target (public cloud, private cloud, on-premises) is chosen per product in the design package | The factory is self-hosted and must serve products with different hosting needs |
| OPS-D12 | How is delivery measured? | DORA's five software delivery metrics (deployment frequency, lead time for changes, change fail rate, failed deployment recovery time, rework rate), plus SLO attainment and cost per product, shown in the Factory Console | Industry-standard measures of speed and stability |
| OPS-D13 | What may teammates run? | Read-only diagnostics freely; pre-approved low-risk runbooks (for example restart a pod, scale out within limits) automatically; anything else needs a person's approval each time | Lets teammates act fast on known fixes while people keep control of the rest |

## Process

Ops works in three loops at once. The platform loop runs continuously, the release loop runs once per build package, and the operate loop never stops. Each loop ends by feeding something back.

**Platform (continuous)**

1. **Infrastructure intake.** When an Architecture and Design package names new infrastructure (a database, a queue, a new region), the Platform Engineer teammate turns the technical requirements into an infrastructure change, posts it in the epic's Commons channel and links it to the work item.
2. **Infrastructure change.** The teammate writes the OpenTofu or Kubernetes change on a branch, runs the plan, policy checks and cost estimate in a sandbox, and opens a pull request with the plan output. An infrastructure engineer reviews and merges; the pipeline applies it.
3. **Golden paths.** The Pipeline Engineer teammate keeps pipeline and infrastructure templates current per stack and helps Build teams adopt them.

**Release (per build package)**

4. **Release intake.** The approved build package arrives. The Release Manager teammate checks it is deployable (artifacts signed, SBOM clean against policy, migrations have rollback, runbook inputs present) and drafts the release plan: environments, rollout strategy, timing, rollback triggers.
5. **Deploy to test and staging.** The pipeline deploys; smoke, contract and performance checks run against staging. Failures go back to Build at once as defects (OPS-D9).
6. **Go-live approval.** The Release Manager teammate assembles the go-live record: release plan, staging results, change risk, open issues. The assigned approvers approve it.
7. **Production rollout.** The pipeline runs a canary or blue-green rollout. The SRE teammate watches the SLOs and triggers automatic rollback if they degrade. The release record is closed with the outcome.

**Operate and feed back (continuous)**

8. **Monitor.** The SRE teammate watches SLOs, error budgets, alerts and cost. It posts a Working on when it looks into an anomaly.
9. **Respond.** On an incident, the Incident Responder teammate opens an incident channel in the Commons, gathers evidence (traces, recent changes, logs), suggests likely causes and runbooks, and drafts internal updates. A person is incident commander and decides on every action that is not a pre-approved runbook (OPS-D13).
10. **Feed back.** The Feedback Router teammate turns each signal into a work item with evidence: a defect or task for Build (linked to the release, commit and story), an infrastructure task for the platform loop, or evidence for Product Studio. After a Sev 1 or Sev 2, it drafts the post-incident review and its follow-up actions.

## Artifacts

Ops produces fifteen artifacts. As in Build, code (infrastructure and pipelines) lives in Bitbucket; records and documents live in the markdown store.

| Artifact | Where it lives | Format | Written by | Accepted by |
| --- | --- | --- | --- | --- |
| Infrastructure code | Bitbucket | OpenTofu, Helm or Kustomize | Platform Engineer teammate, infrastructure engineers | Engineer who merges |
| Pipeline templates | Bitbucket | Pipeline as code (Bitbucket Pipelines or the chosen CI) | Pipeline Engineer teammate | DevOps lead |
| Policies | Bitbucket | Open Policy Agent (Rego) | Security and Compliance teammate | Security architect |
| Environment catalogue | Markdown store | Markdown with front matter per environment | Platform Engineer teammate (kept current from state) | Not needed |
| Infrastructure change record | Markdown store | Markdown linking the PR, plan, cost estimate, policy results | Platform Engineer teammate | Engineer who merges |
| Release plan | Markdown store | Markdown | Release Manager teammate | DevOps lead |
| Go-live record | Markdown store | Markdown | Release Manager teammate | Assigned approvers |
| Release record | Markdown store | Markdown with outcome, timings, rollbacks | Release Manager teammate | Not needed |
| SLO definitions | Bitbucket, beside the service | OpenSLO YAML | SRE teammate | Service owner |
| Dashboards and alerts | Bitbucket | As code for the chosen observability stack | SRE teammate | DevOps lead |
| Runbooks | Markdown store | Markdown with executable steps marked as pre-approved or not | SRE teammate, from Build's runbook inputs | DevOps lead |
| Incident record | Markdown store, synced to the incident tool | Markdown timeline | Incident Responder teammate | Incident commander |
| Post-incident review | Markdown store | Markdown, blameless template | Feedback Router teammate | Incident commander |
| Feedback work items | Markdown store, synced to Jira or Target Process | Defects, tasks, evidence notes | Feedback Router teammate | Receiving team triages |
| Delivery metrics report | Factory Console, from the index | DORA five metrics, SLO, cost | Observability (automatic) | Not needed |

Proposed folder layout, continuing the Build layout:

```text
products/picking/releases/2026.12/
  build-package.md          # from Build
  release-plan.md
  go-live.md                # approval record
  release-record.md
products/picking/operations/
  slos.md                   # summary; OpenSLO files live with the code
  runbooks/
    allocation-latency.md
  incidents/
    INC-0012-wave-release-timeouts.md
    INC-0012-review.md
platform/
  environments/
    staging.md
    production-eu.md
  changes/
    CHG-0088-add-wave-queue.md
  golden-paths/
    node-service.md         # how to use the template
```

## Functional requirements

Thirty-nine requirements, grouped by area. Priority uses MoSCoW. "Based on" names the practice or standard each one follows; "Factory" means it comes from the factory's own decisions.

### Platform and infrastructure as code

| ID | Requirement | Priority | Based on |
| --- | --- | --- | --- |
| OPS-PLT-01 | All infrastructure defined as code in Bitbucket; no manual changes to shared environments (OPS-D1) | Must | Infrastructure as code |
| OPS-PLT-02 | Every infrastructure pull request shows the plan, policy results and a cost estimate | Must | Factory |
| OPS-PLT-03 | Only the pipeline applies changes, after a person merges (OPS-D2) | Must | Factory |
| OPS-PLT-04 | Drift detection on every environment, raised as a work item | Must | GitOps |
| OPS-PLT-05 | Reusable, versioned modules per hosting target (OPS-D11) | Should | Platform engineering |
| OPS-PLT-06 | Environment catalogue in the markdown store kept current from infrastructure state | Must | Factory |

### Pipelines and environments

| ID | Requirement | Priority | Based on |
| --- | --- | --- | --- |
| OPS-PIP-01 | Golden-path pipeline templates per stack, including Build's quality gates, scans and SBOM (OPS-D4) | Must | Platform engineering |
| OPS-PIP-02 | Pipelines run on Bitbucket Pipelines or an existing CI through the Tool Gateway | Must | Factory |
| OPS-PIP-03 | Pipeline failures caused by code are routed to the author's coding teammate; failures caused by the platform go to Ops | Must | Factory |
| OPS-ENV-01 | Ephemeral preview environment per pull request where the stack allows (OPS-D5) | Should | Preview environments |
| OPS-ENV-02 | Staging built from the same code as production, with masked or synthetic data | Must | Factory |
| OPS-ENV-03 | Environments torn down automatically when idle past a set time | Should | Cost control |

### Release and go-live

| ID | Requirement | Priority | Based on |
| --- | --- | --- | --- |
| OPS-REL-01 | Deployability check on every build package: signed artifacts, SBOM within policy, migrations with rollback, runbook inputs present | Must | Factory |
| OPS-REL-02 | Release plan per release: environments, rollout strategy, timing, rollback triggers | Must | Release management |
| OPS-REL-03 | Go-live record approved by the work item's assigned approvers before any production rollout | Must | Factory (confirmed) |
| OPS-REL-04 | Canary or blue-green rollout with automatic rollback on SLO degradation (OPS-D6) | Must | Progressive delivery |
| OPS-REL-05 | Feature flag states recorded per environment and changed only through the release record | Should | Feature management |
| OPS-REL-06 | Change freeze windows and blackout dates enforced by the pipeline | Should | Change management |
| OPS-REL-07 | Release record closed with outcome, timings and any rollback | Must | Factory |

### Observability

| ID | Requirement | Priority | Based on |
| --- | --- | --- | --- |
| OPS-OBS-01 | OpenTelemetry instrumentation required by the golden paths (OPS-D7) | Must | OpenTelemetry |
| OPS-OBS-02 | SLOs per service, derived from technical requirements, stored as OpenSLO | Must | Site reliability engineering |
| OPS-OBS-03 | Error budget policy: releases slow down or stop when a budget is spent | Should | SRE error budgets |
| OPS-OBS-04 | Dashboards and alerts defined as code, beside the service | Must | Observability as code |
| OPS-OBS-05 | Every alert links to a runbook | Must | SRE practice |

### Incidents

| ID | Requirement | Priority | Based on |
| --- | --- | --- | --- |
| OPS-INC-01 | Severity levels with response targets per level | Must | Incident management |
| OPS-INC-02 | A person is incident commander for every incident; teammates assist (OPS-D8) | Must | Factory |
| OPS-INC-03 | Incident channel in the Commons opened automatically, with recent changes and relevant traces attached | Must | Factory |
| OPS-INC-04 | Pre-approved runbooks run automatically; all other actions need a person's approval each time (OPS-D13) | Must | Factory |
| OPS-INC-05 | Blameless post-incident review for every Sev 1 and Sev 2, with tracked follow-ups | Must | Blameless postmortems |

### Feedback to Build and Product

| ID | Requirement | Priority | Based on |
| --- | --- | --- | --- |
| OPS-FBK-01 | Every production signal becomes a work item with evidence (OPS-D9) | Must | Factory |
| OPS-FBK-02 | Defects for Build are linked to the release, commit, story and failing signal, and require a regression test (BLD-DEF-03) | Must | Factory |
| OPS-FBK-03 | Duplicate signals are merged into one work item with a count and timeline | Must | Alert deduplication |
| OPS-FBK-04 | Usage, reliability and performance insight sent to Product Studio as evidence linked to features | Should | Productboard-style evidence |
| OPS-FBK-05 | Feedback items sync two-way with Jira or Target Process, and their status shows back in Ops | Must | Factory |

### Security, cost and measurement

| ID | Requirement | Priority | Based on |
| --- | --- | --- | --- |
| OPS-SEC-01 | Policy as code on every infrastructure plan and manifest (OPS-D10) | Must | Open Policy Agent |
| OPS-SEC-02 | Only signed images deploy; new vulnerabilities in running images raise defects | Must | Supply-chain security |
| OPS-SEC-03 | Secrets only from the Secrets Vault; teammates use short-lived, scoped credentials | Must | Factory |
| OPS-FIN-01 | Cost per product and per environment, with anomaly alerts routed as feedback | Should | FinOps |
| OPS-GOV-01 | DORA's five metrics, SLO attainment and cost shown per product in the Factory Console (OPS-D12) | Must | DORA |

## AI teammates

Ops teammates follow [AI Teammates: Design](kombuisco-teammates.md): each has its own model, memory and skills, and a human owner. Ops teammates have the tightest limits in the factory, because they work closest to production. Their memory is especially valuable: an SRE teammate that remembers how the picking system failed last winter diagnoses the next incident faster.

### Teammate roster

| Teammate | Role | Model (suggested) | Skills | Knowledge packs | What its memory builds up | Human owner |
| --- | --- | --- | --- | --- | --- | --- |
| Platform Engineer | Infrastructure changes, modules, environment catalogue, drift | Sonnet 5.5 | OpenTofu; Kubernetes; cloud provider skills; cost estimation | Platform pack (modules, environments, limits) | Quirks of each environment; changes that caused trouble | Infrastructure lead |
| Pipeline Engineer | Golden-path templates; helps Build adopt them; fixes platform-side pipeline failures | Sonnet 5.5 | Pipelines as code; build caching; supply-chain tooling | Platform pack; stack packs | Slow and flaky pipeline steps; team-specific needs | DevOps lead |
| Release Manager | Deployability check, release plan, go-live record, release record | Sonnet 5.5 | Release plan and go-live templates; change risk scoring | Product pack; release history | Which kinds of change failed before; approvers' concerns | DevOps lead |
| SRE | SLOs, dashboards, alerts, runbooks; watches rollouts and production health | Sonnet 5.5, escalating to Opus 5.5 | OpenTelemetry; OpenSLO; runbook writing; capacity planning | System packs; incident history | Normal behaviour of each service; seasonal patterns; past failure modes | SRE lead |
| Incident Responder | Triage, evidence gathering, likely causes, runbook suggestions, internal updates | Opus 5.5 at high effort | Incident triage; log and trace analysis; communication template | System packs; incident history; recent changes | Which signals mattered in past incidents; dead ends to skip | SRE lead |
| Feedback Router | Turns signals into work items for Build, platform or Product; deduplicates; drafts post-incident reviews | Haiku 5.5, escalating to Sonnet 5.5 | Defect writing; deduplication; blameless review template | Product pack; work item map | Which team owns which kind of problem; how receivers triaged past items | DevOps lead |
| Security and Compliance | Policies as code, image and SBOM checks, vulnerability watch on running software | Sonnet 5.5 | Open Policy Agent; CIS benchmarks; vulnerability triage | Security pack; threat models | Accepted risks; false positives | Security architect |
| Cost Analyst | Cost per product and environment, anomalies, right-sizing suggestions | Haiku 5.5 | FinOps; cost reports | Platform pack | Normal spend patterns; savings already rejected | Infrastructure lead |
| Documentation Writer (shared) | Runbooks and release notes in the documentation standard | Haiku 5.5 | Documentation standard | Product pack | Style corrections | Documentation lead |

### Who does what at each step

| Step | Teammates who do the work | Teammates who advise | Person who decides |
| --- | --- | --- | --- |
| 1. Infrastructure intake | Platform Engineer | Security and Compliance, Cost Analyst | Infrastructure lead |
| 2. Infrastructure change | Platform Engineer | Security and Compliance | Engineer reviews and merges |
| 3. Golden paths | Pipeline Engineer | Senior Engineer teammates from Build | DevOps lead |
| 4. Release intake | Release Manager | Security and Compliance, SRE | DevOps lead |
| 5. Deploy to test and staging | Pipeline (automatic), Release Manager | SRE | Not needed unless checks fail |
| 6. Go-live approval | Release Manager, Documentation Writer | SRE, Security and Compliance | Assigned approvers approve |
| 7. Production rollout | Pipeline (automatic), SRE (watches, can trigger rollback) | Release Manager | DevOps engineer on duty can stop the rollout |
| 8. Monitor | SRE, Cost Analyst, Security and Compliance | Feedback Router | Not needed |
| 9. Respond | Incident Responder, SRE | Senior Engineer teammate for the affected system (from Build) | Incident commander |
| 10. Feed back | Feedback Router | Incident Responder | Receiving team triages |

### Ops moments in the Commons

| Moment | Post type and channel | Who joins |
| --- | --- | --- |
| An infrastructure change is planned | Working on, in the epic or platform channel | Build teammates who depend on it; Security and Compliance |
| A build package is not deployable | Blocker, in the epic channel | Release Packager and Application Architect teammates from Build |
| Go-live is ready for approval | Handover, in the epic channel | Assigned approvers are notified directly |
| A rollout is rolled back | Blocker, in the system channel | Build's Senior Engineer teammate for the system; the release's coding teammates |
| An incident opens | Its own incident channel | Incident Responder, SRE, the affected system's Senior Engineer teammate, the people on call |
| A problem is sent to Build | Handover, in the system channel, with the defect linked | Build's Test Analyst triages; a coding teammate picks it up |
| A trend matters to Product | Advice, in the product channel | Product Strategist and Feedback Analyst teammates in Product Studio |

### What teammates may and may not do

| Teammates may, on their own | Teammates never, even if asked by another teammate |
| --- | --- |
| Write infrastructure and pipeline changes and open pull requests | Merge infrastructure changes or apply them to any shared environment |
| Run plans, policy checks, cost estimates and read-only diagnostics | Change production directly, outside the pipeline |
| Run runbooks marked as pre-approved, within their limits | Run any other remediation without a person's approval |
| Trigger an automatic rollback when SLOs degrade during a rollout | Start a rollout, or approve a go-live |
| File defects and tasks for Build, and evidence for Product | Close an incident, or send updates to customers |
| Draft release plans, runbooks and post-incident reviews | Change SLOs, alert thresholds, policies or freeze windows without the owner |

## The feedback loop and go-live

### How problems get back into the Build pipeline

Stevie asked for Ops to feed bugs and issues back into the Build pipeline. The loop works the same way for every kind of signal:

1. **Detect.** A signal arrives: an incident, a failed or rolled-back deployment, an SLO burning too fast, an error spike, a new vulnerability in a running image, a cost anomaly, or a finding from a post-incident review.
2. **Enrich.** The Feedback Router teammate attaches the evidence: the release and commit that introduced the change, the stories in that release, traces and logs, how often it happened and who is affected.
3. **Deduplicate.** If the same problem is already open, the new signal is added to it (count and timeline) instead of creating a new item.
4. **Route.** A code problem becomes a defect for Build, linked to the story and the system's repository. A platform problem becomes an infrastructure task in Ops. A pattern of use becomes evidence for Product Studio. A design flaw is flagged to Architecture and Design.
5. **Announce.** A Handover post in the system's Commons channel tells the receiving teammates; Build's Test Analyst triages it within the agreed time and a coding teammate picks it up.
6. **Close the loop.** When the fix ships in a later build package, Ops checks the signal has stopped and closes the item. Each defect requires a regression test (BLD-DEF-03), so the same bug cannot quietly return.

Urgent production fixes follow the same path, but faster: a hotfix build package with a reduced test scope, agreed in advance per severity, still needs an engineer's merge and the assigned approvers' go-live approval.

### Go-live approval

Go-live is the last gate in the factory. The go-live record holds:

- the approved build package and its test completion report;
- staging results: smoke, contract and performance checks;
- the release plan: rollout strategy, timing, rollback triggers and who is on duty;
- change risk: size of the change, systems affected, past failure rate for similar changes;
- open defects and accepted risks.

The work item's assigned approvers approve it (confirmed by Stevie). Rollout cannot start without that approval, and the pipeline enforces it. Afterwards the release record captures what happened, so the next go-live decision is better informed.

## Non-functional requirements

| Area | Requirement |
| --- | --- |
| Safety | No teammate holds credentials that can change production outside the pipeline |
| Audit | Every Ops teammate action (plan, runbook step, rollback, work item) is logged with the teammate, model, approver and evidence |
| Speed | Incident channel and first evidence summary within 2 minutes of a Sev 1 alert (target, to confirm) |
| Availability | The factory's own release and incident functions keep working when the factory's other studios are down |
| Isolation | Plans, diagnostics and runbooks run from sandbox runners with scoped, short-lived credentials |
| Portability | Modules and pipelines work across the hosting targets chosen per product (OPS-D11) |
| Cost | Model use for Ops teammates budgeted per product, with Opus reserved for incident response |

## Open questions

1. **Confirm OPS-D2 and OPS-D13:** people merge every infrastructure change and approve every non-pre-approved action; teammates can run pre-approved runbooks and trigger automatic rollback.
2. **Hosting targets:** which clouds or data centres must the first products run on?
3. **Kubernetes:** is Kubernetes the standard runtime, which makes GitOps with Argo CD or Flux the default?
4. **Observability stack:** which tools receive the OpenTelemetry data (for example Grafana, Datadog, Elastic)?
5. **Incident tooling:** sync incidents to an existing tool (for example PagerDuty, Opsgenie or Jira Service Management), or keep them only in the markdown store and the Commons?
6. **CI:** the same question as in Build: Bitbucket Pipelines or an existing CI server?
7. **Hotfix rules:** what reduced test scope is acceptable per severity?

## Sources

Opened on 5 Dec 2026:

- [DORA's software delivery performance metrics](https://dora.dev/guides/dora-metrics/)
- [DORA: the four key metrics become five (CD Foundation)](https://cd.foundation/blog/2025/10/16/dora-5-metrics/)
- [OpenTofu vs Terraform for platform teams, 2026 (env0)](https://www.env0.com/guides/opentofu-vs-terraform-full-comparison-for-platform-teams-2026)

Other practices named in this doc (GitOps, Argo CD, Flux, OpenTelemetry, OpenSLO, Open Policy Agent, Sigstore, CIS benchmarks, SRE error budgets, blameless reviews) are cited from general knowledge, not re-checked today.


## Decisions of 2026-12-08 (gap review)

The owner answered the design gap review on 2026-12-08 (`.claude/steering/design/gap.md` §16). These decisions are the target for this document; where an earlier section above says otherwise, this section wins. The phase that builds each part is in `.claude/specs/kombuisco-roadmap.md` (K06 to K20).

- **Platform** (K13): the environment catalogue (preview per pull request, test, staging, production) with version and drift; infrastructure changes with plan, policy and cost; drift alerts with "adopt into code" or "revert"; golden-path templates. Infrastructure runs on the local VM from the infrastructure accelerator (`nooblyjs-accl-infrastructure`).
- **Releases and go-live:** release plans; the go-live gate (staging results, rollout steps, change risk, runbook, open issues); rollout progress with canary health and automatic rollback.
- **Operations:** SLOs and error budgets, alerts with runbooks, cost by environment. **Incidents:** a live page with timeline, commander, ranked causes, suggested runbook steps that a person approves, updates, and a post-incident review. **Feedback:** the production feedback router, which turns signals into work for Build, Platform or Product.
- The Ops Studio screens are the Ops artboards of the new design; their content comes from the store.
