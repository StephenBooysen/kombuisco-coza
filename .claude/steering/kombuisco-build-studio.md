---
inclusion: manual
type: Steering
title: 'KombuisCo: Build Studio'
description: 'Build: technical design documents, test documents and code from the design package; decisions BD-D1 to BD-D12, requirements and teammates.'
tags: [kombuisco, steering, target]
---

# KombuisCo: Build Studio

> **Status:** Draft v1 · 2026-12-05. **Target design for KombuisCo, not yet built.** Moved from its claude.ai doc
> (https://claude.ai/artifact/9YVzv9MxvC2WkmnU1GcT7k) on 2026-12-05; **this file is now the master** and the claude.ai doc is a frozen
> snapshot. Where this differs from what is built, the code is today and this file is the target; the gaps are the phases
> of `.claude/specs/kombuisco-roadmap.md`. What people see says KombuisCo; code identifiers keep their `nooblyjs` names until K17.
> Loaded on demand (`inclusion: manual`): pull it in with `#kombuisco-build-studio` when the work touches it.

---

## Purpose and scope

Build Studio is where application architects, engineers and testers turn an approved Architecture and Design package into working, tested software. It produces three families of artifacts: **technical design documents** (how each affected system changes), **testing documents** (test plans, test cases and test reports), and the **code itself** (source, tests, infrastructure hooks and pull requests). Its output is a build package that Ops Studio deploys and runs.

**Input:** the approved design package from [Design Studio: Architecture and Design Capability](kombuisco-design-studio.md): business requirements, solution architecture, ADRs, contracts (OpenAPI, AsyncAPI, JSON Schema), technical requirements and the threat model, all traced back to the stories and UX artifacts from Product Studio.

**Output:** a release candidate with its evidence (test completion report, quality-gate results, SBOM, deployment notes and runbook inputs), approved by the work item's assigned approver before Ops starts.

> *Diagram in the original doc: build flow · technical design, code and tests, 2 approvals.*

Inside Build, teammates work as far as they can on their own: they draft technical designs, write code in sandboxes, generate and run tests and open pull requests. People stay in charge at three points: the application architect accepts the technical design, an engineer reviews and merges every pull request, and the assigned approver signs off the build package to Ops. Only the last is a team handover; the other two are checks inside the team.

## Capability decisions

Twelve proposed decisions shape Build Studio. Each is a recommendation for Stevie to confirm or change; BD-D1 and BD-D2 matter most because they decide where code lives and where people must step in.

| ID | Question | Proposed decision | Why |
| --- | --- | --- | --- |
| BD-D1 | Where does code live? | Code lives in Git repositories in Bitbucket, not in the markdown store. The markdown store holds the technical design, the testing documents and a code record per work item that links to the repository, branches, pull requests, commits and builds | Code needs branches, diffs, merges and history, which only Git gives. The markdown store stays a plain folder, as decided, and still shows the whole picture |
| BD-D2 | Where must a person step in? | Three points: the application architect accepts each technical design (an in-team check), an engineer reviews and merges every pull request (teammates never merge to a protected branch; decided 2026-12-08: a person may merge through the write gate, and the merge write is built in K12), and the assigned approver signs off the build package to Ops (the team handover) | Matches the rule that agents go as far as they can, while keeping a named human accountable for every line that reaches the main branch |
| BD-D3 | What is a technical design document? | One per epic per affected system, written in markdown from a template: scope, component changes, code structure, data changes and migrations, contract implementation, error handling, configuration and feature flags, observability, test approach, rollout and rollback | Gives engineers and coding teammates an unambiguous brief. System designs from Architecture and Design say what; the technical design says how, inside the code base |
| BD-D4 | How is work split for coding? | Spec-driven: the technical design and stories are broken into small tasks, each sized for one pull request. Each task has its own branch, sandbox and coding teammate | Small, well-specified tasks are where coding agents are most reliable, and small pull requests are faster to review |
| BD-D5 | When are tests designed? | Tests come first: test cases are derived from acceptance criteria and contracts before code is written, and automated tests ship in the same pull request as the code | Acceptance criteria become executable checks; reviewers see the tests that prove each change |
| BD-D6 | Which testing documents? | A lightweight set based on ISO/IEC/IEEE 29119-3: test plan per release, test design per epic, test cases (Gherkin where behaviour is user-facing), and a test completion report per release | A recognised standard, cut down to what a delivery team actually reads |
| BD-D7 | Which test levels and quality gates? | Unit, component, contract (generated from OpenAPI and AsyncAPI), integration, end-to-end (Playwright for web), accessibility, performance and security (static analysis, dependency, secret and licence scans). Gates are set per product, with factory defaults | One quality bar, visible to everyone, enforced by the pipeline rather than by memory |
| BD-D8 | Which stacks can the factory build? | Any stack the design names. The factory itself is native Node.js; target systems use whatever Architecture and Design chose. Coding teammates are specialised per stack and per system through knowledge packs | Stevie's senior engineer example: a teammate that knows the picking system and its stack |
| BD-D9 | How do contracts reach the code? | Contract-first: server stubs, clients and mock servers are generated from the approved contracts, and contract tests fail the build on drift | Build cannot quietly change an interface that other teams rely on |
| BD-D10 | What if the design is wrong? | Build raises a change request to Architecture and Design through the Commons; small deviations are recorded as a proposed ADR and accepted by the solution architect | Keeps the approved design truthful without stopping work for every detail |
| BD-D11 | How is everything traced? | Front matter links story to technical design, task, branch, pull request, test case, test run and defect. The Sync Engine keeps Jira, Target Process and Bitbucket in step both ways | Answers "is this story done and proven?" from one place |
| BD-D12 | What goes to Ops? | A build package: versioned release candidate, test completion report, quality-gate results, SBOM, deployment and configuration notes, migration steps, runbook inputs and known issues. Default approver: application architect | Gives Ops everything it needs to deploy, run and roll back without asking |

## Process

Ten steps take an approved design package to an approved build package. Steps 2 and 3 run side by side, and steps 5 to 8 repeat for every task until the epic is done.

**Plan**

1. **Intake.** The approved design package arrives as a build work item. The Application Architect teammate checks it is buildable (contracts complete, technical requirements testable, systems known), posts questions to the epic's Commons channel, and lists the affected systems and repositories.
2. **Technical design.** For each affected system, the Application Architect teammate drafts the technical design document with the senior engineer teammate for that system. The application architect reviews and accepts it.
3. **Test planning.** In parallel, the Test Designer teammate drafts the test design for the epic: test conditions from each acceptance criterion, contract and technical requirement, test levels, data needs and environments. The test lead reviews it.
4. **Task breakdown.** The Task Planner teammate splits the technical design into small tasks, each with a definition of done, the tests it must add, and dependencies. Tasks sync to Jira or Target Process.

**Build and verify**

5. **Implement.** A coding teammate picks up a task, creates a branch, and works in an isolated sandbox: generated contract stubs first, then tests from the test cases, then code until the tests pass. It posts Working on in the Commons and opens a pull request with an evidence pack (what changed, why, test results, risks).
6. **Review.** The Code Reviewer and Security Reviewer teammates review the pull request first. Then an engineer reviews it, asks for changes or approves, and merges. Teammates fix review comments themselves.
7. **Verify.** The pipeline runs the quality gates on every pull request and on the main branch. The Test Automation teammate keeps the end-to-end, contract and performance suites current; the Test Analyst teammate triages failures and separates flaky tests from real defects.
8. **Defects.** Defects found by tests or testers are filed as markdown work items linked to the failing test and story, fixed by a coding teammate on a new task, and re-tested.

**Hand over**

9. **Test completion.** When all tasks for the release are merged, the Test Analyst teammate drafts the test completion report: coverage of acceptance criteria, results by level, open defects and residual risk. The test lead accepts it.
10. **Build package.** The Release Packager teammate assembles the build package (BD-D12). The assigned approver approves it, and Ops Studio starts.

## Artifacts

Build produces fourteen artifacts. Documents live in the markdown store; code lives in Bitbucket and is represented in the store by a code record (BD-D1).

| Artifact | Where it lives | Format | Written by | Accepted by |
| --- | --- | --- | --- | --- |
| Technical design document | Markdown store | Markdown from template, Mermaid or C4 as text | Application Architect teammate, senior engineer teammate | Application architect |
| Task list | Markdown store, synced to Jira or Target Process | Markdown work items | Task Planner teammate | Lead engineer |
| Code record | Markdown store | Markdown with front matter linking repos, branches, PRs, commits, builds | Sync Engine (automatic) | Not needed |
| Source code | Bitbucket | The target stack's languages | Coding teammates, engineers | Engineer who merges |
| Generated stubs, clients and mocks | Bitbucket | Generated from OpenAPI, AsyncAPI, JSON Schema | Coding teammates | Engineer who merges |
| Automated tests | Bitbucket, beside the code | Unit and integration in the stack's framework; Playwright; Gherkin features | Coding and Test Automation teammates | Engineer who merges |
| Pull request evidence pack | Bitbucket PR description, mirrored to the store | Markdown | Coding teammate | Reviewing engineer |
| Test plan (per release) | Markdown store | Markdown, ISO/IEC/IEEE 29119-3 based | Test Designer teammate | Test lead |
| Test design (per epic) | Markdown store | Markdown with a coverage matrix | Test Designer teammate | Test lead |
| Test cases | Markdown store (manual), Bitbucket (automated) | Markdown or Gherkin | Test Designer teammate | Test lead |
| Test run results | Markdown store, from pipeline output | Markdown summary with JUnit XML attached | Test Analyst teammate | Not needed |
| Defects | Markdown store, synced to Jira | Markdown work items | Test Analyst teammate, testers | Test lead (triage) |
| Test completion report | Markdown store | Markdown | Test Analyst teammate | Test lead |
| Build package | Markdown store, linking the release candidate and SBOM | Markdown manifest, CycloneDX SBOM | Release Packager teammate | Assigned approver |

Proposed folder layout, continuing the Architecture and Design layout:

```text
products/picking/epics/EP-042-wave-picking/
  build/
    technical-design/
      picking-service.md      # one per affected system
      wms-adapter.md
    tasks/
      TSK-0311-allocation-endpoint.md
    code/
      picking-service.md      # code record: repo, branches, PRs, builds
    testing/
      test-design.md
      cases/
        TC-0420-wave-release.md
      runs/
        2026-12-14-main-1287.md
      defects/
        DEF-0057-double-allocation.md
products/picking/releases/2026.12/
  test-plan.md
  test-completion-report.md
  build-package.md
```

The repository for each system keeps its own conventions. The factory adds only a small `.factory/` folder (links back to the epic and the technical design, and the repository's coding rules as teammate skills), so engineers can work in the repository without the factory.

## Functional requirements

Forty-four requirements, grouped by area. Priority uses MoSCoW. "Based on" names the practice or standard each one follows; "Factory" means it comes from the factory's own decisions.

### Intake and technical design

| ID | Requirement | Priority | Based on |
| --- | --- | --- | --- |
| BLD-INT-01 | Receive the approved design package as a build work item with all linked product and design records | Must | Factory |
| BLD-INT-02 | Buildability check: contracts complete, technical requirements measurable, affected systems and repositories identified | Must | Definition of ready |
| BLD-TD-01 | Technical design document per epic per affected system, from a template (BD-D3) | Must | Factory |
| BLD-TD-02 | Technical design traces every section to the stories, ADRs, contracts and technical requirements it implements | Must | Traceability |
| BLD-TD-03 | Application architect accepts each technical design before coding starts on that system | Must | Factory (BD-D2) |
| BLD-TD-04 | Code-aware drafting: the teammate reads the current repository (structure, patterns, hotspots) before proposing changes | Must | Codebase-aware agents |
| BLD-TD-05 | Design deviations raised as change requests or proposed ADRs (BD-D10) | Must | Factory |

### Tasks and coding

| ID | Requirement | Priority | Based on |
| --- | --- | --- | --- |
| BLD-TSK-01 | Break technical designs into tasks sized for one pull request, each with a definition of done and required tests | Must | Spec-driven development |
| BLD-TSK-02 | Task dependencies and a suggested order; independent tasks run in parallel on separate sandboxes | Must | Factory |
| BLD-TSK-03 | Tasks sync two-way with Jira or Target Process | Must | Factory |
| BLD-COD-01 | Coding teammates work only in isolated sandbox runners with no access to production data or secrets | Must | Factory |
| BLD-COD-02 | One branch per task, named from the task ID; commits reference the task | Must | Git practice |
| BLD-COD-03 | Generate server stubs, clients and mock servers from approved contracts (BD-D9) | Must | Contract-first |
| BLD-COD-04 | Follow each repository's coding rules, read from `.factory/` and the system's knowledge pack | Must | Factory |
| BLD-COD-05 | Engineers can take over any task, pair with a teammate in VS Code through the factory's extension, or hand a task back | Must | Human-in-the-loop |
| BLD-COD-06 | Stop and ask in the Commons when the task is ambiguous, rather than guess | Must | Factory |
| BLD-COD-07 | Database migrations written as forward and rollback scripts, tested in the sandbox | Should | Evolutionary database design |
| BLD-COD-08 | Feature flags for incomplete or risky changes, named in the technical design | Should | Trunk-based development |

### Review and merge

| ID | Requirement | Priority | Based on |
| --- | --- | --- | --- |
| BLD-REV-01 | Every pull request carries an evidence pack: summary, linked task and story, test results, risks, screenshots for UI changes | Must | Agent PR practice |
| BLD-REV-02 | AI code review and security review run before a person is asked to review | Must | Factory |
| BLD-REV-03 | Only a person can approve and merge into a protected branch; teammates cannot change branch protection | Must | Factory (BD-D2) |
| BLD-REV-04 | Teammates address review comments and push fixes on the same pull request | Must | Factory |
| BLD-REV-05 | Review comments that recur become proposed coding rules for the repository | Should | Learning teammates |

### Testing

| ID | Requirement | Priority | Based on |
| --- | --- | --- | --- |
| BLD-TST-01 | Test plan per release and test design per epic (BD-D6) | Must | ISO/IEC/IEEE 29119-3 |
| BLD-TST-02 | Every acceptance criterion maps to at least one test case; gaps are flagged | Must | Requirements coverage |
| BLD-TST-03 | Test cases written before code; user-facing behaviour in Gherkin | Must | BDD, test-first |
| BLD-TST-04 | Contract tests generated from OpenAPI and AsyncAPI fail the build on drift | Must | Consumer-driven contracts |
| BLD-TST-05 | End-to-end tests for web UIs with Playwright, driven from the UX flows | Must | Factory |
| BLD-TST-06 | Accessibility checks against WCAG 2.2 AA on UI changes | Must | WCAG 2.2 |
| BLD-TST-07 | Performance tests for technical requirements that set response time or throughput | Should | ISO/IEC 25010 |
| BLD-TST-08 | Test data generated or masked; no production personal data in sandboxes | Must | Data protection |
| BLD-TST-09 | Flaky-test detection and quarantine requires a tester's approval, never a teammate's alone | Must | Factory |
| BLD-TST-10 | Manual and exploratory test sessions recorded as markdown with findings | Should | Exploratory testing |

### Quality gates and defects

| ID | Requirement | Priority | Based on |
| --- | --- | --- | --- |
| BLD-QG-01 | Configurable gates per product with factory defaults: tests pass, coverage threshold, static analysis, dependency, secret and licence scans | Must | Factory (BD-D7) |
| BLD-QG-02 | Gates run on every pull request and on the main branch through Bitbucket Pipelines or existing CI via the Tool Gateway | Must | CI practice |
| BLD-QG-03 | Gate results shown on the work item and in the pull request | Must | Factory |
| BLD-DEF-01 | Defects as markdown work items linked to story, test case and failing run, synced to Jira | Must | Factory |
| BLD-DEF-02 | Severity and priority suggested by the Test Analyst teammate, set by the test lead | Must | Factory |
| BLD-DEF-03 | Fix tasks add a regression test that fails before the fix | Must | Regression testing |

### Traceability, handover and governance

| ID | Requirement | Priority | Based on |
| --- | --- | --- | --- |
| BLD-TRC-01 | Trace story to technical design, task, PR, test case, run and defect in front matter (BD-D11) | Must | Factory |
| BLD-TRC-02 | Story readiness view: "done and proven" only when code is merged and its tests pass | Must | Factory |
| BLD-HND-01 | Build package assembled automatically and approved by the assigned approver (BD-D12) | Must | Factory |
| BLD-HND-02 | SBOM in CycloneDX for every release candidate | Must | Supply-chain security |
| BLD-HND-03 | Build package cannot be sent for approval while a Must gate fails or a critical defect is open | Must | Factory |

## AI teammates

Builders work with teammates as described in [AI Teammates: Design](kombuisco-teammates.md): each has its own model, memory and skills, and a human owner. Build has the most teammates of any studio, because coding and testing are where agents can do the most work. Coding teammates are specialised per system, so the picking system has its own senior engineer teammate that knows its code, history and quirks.

### Teammate roster

| Teammate | Role | Model (suggested) | Skills | Knowledge packs | What its memory builds up | Human owner |
| --- | --- | --- | --- | --- | --- | --- |
| Application Architect | Buildability check, technical design documents, design deviations | Opus 5.5 at high effort | Technical design template; code structure analysis; migration design | System packs; decision log; principles | Patterns each code base uses; designs the architect corrected | Application architect |
| Senior Engineer (one per system, for example Picking) | Hardest tasks in its system; advises other coding teammates; co-writes the technical design | Sonnet 5.5, escalating to Opus 5.5 | The system's coding rules; debugging; refactoring | That system's pack (code map, hotspots, past incidents) | Fragile areas, conventions, reviewer preferences for that system | Lead engineer for the system |
| Coding teammate (pool) | Implements tasks in sandboxes, test-first, opens pull requests | Sonnet 5.5 | Stack skills (for example Node.js, Java, .NET); contract code generation; PR evidence pack | System pack for the task's repository | Review feedback on its own pull requests | Lead engineer |
| Task Planner | Splits technical designs into PR-sized tasks with dependencies | Sonnet 5.5 | Task sizing; dependency analysis | System packs | How long tasks really took; which splits caused rework | Lead engineer |
| Code Reviewer | First review of every pull request against the technical design and coding rules | Opus 5.5 | Review checklist; coding rules as skills | System packs; decision log | Findings engineers overruled, and why | Lead engineer |
| Security Reviewer | Security review of pull requests; reads scan results; checks threat-model mitigations | Sonnet 5.5, escalating to Opus 5.5 | OWASP ASVS; secure coding; scan triage | Security pack; threat model | Accepted risks and false positives | Security architect |
| Test Designer | Test plan, test design, test cases from acceptance criteria and contracts | Sonnet 5.5 | ISO/IEC/IEEE 29119-3; Gherkin; test design techniques | Product pack; system packs | Areas where defects escaped; testers' corrections | Test lead |
| Test Automation Engineer | Writes and maintains end-to-end, contract and performance tests | Sonnet 5.5 | Playwright; contract testing; performance scripting | System packs; UX flows | Flaky selectors and slow tests; environment quirks | Test automation lead |
| Test Analyst | Triages failures, files defects, drafts the test completion report | Haiku 5.5, escalating to Sonnet 5.5 | Failure triage; defect writing; report template | Product pack | Known flaky tests; recurring failure causes | Test lead |
| Release Packager | Assembles the build package, SBOM and deployment notes | Haiku 5.5 | Build package template; CycloneDX | Ops runbook standard | What Ops sent back for and why | Application architect |
| Documentation Writer (shared) | Developer docs, READMEs and release notes from merged work | Haiku 5.5 | Documentation standard | Product pack | Style corrections | Documentation lead |

### Who does what at each step

| Step | Teammates who do the work | Teammates who advise | Person who decides |
| --- | --- | --- | --- |
| 1. Intake | Application Architect | Senior Engineer per affected system | Application architect |
| 2. Technical design | Application Architect, Senior Engineer | Code Reviewer, Security Reviewer | Application architect accepts |
| 3. Test planning | Test Designer | Test Automation Engineer, Senior Engineer | Test lead accepts |
| 4. Task breakdown | Task Planner | Senior Engineer | Lead engineer |
| 5. Implement | Coding teammate (or Senior Engineer for hard tasks) | Senior Engineer, Test Automation Engineer | Engineer can take over at any time |
| 6. Review | Code Reviewer, Security Reviewer, coding teammate (fixes) | Senior Engineer | Engineer approves and merges |
| 7. Verify | Test Automation Engineer, Test Analyst | Coding teammate | Tester decides on quarantine |
| 8. Defects | Test Analyst (files), coding teammate (fixes) | Senior Engineer | Test lead sets severity |
| 9. Test completion | Test Analyst | Test Designer | Test lead accepts |
| 10. Build package | Release Packager, Documentation Writer | Application Architect | Assigned approver approves |

### Build moments in the Commons

| Moment | Post type and channel | Who joins |
| --- | --- | --- |
| A coding teammate starts a task | Working on, in the epic channel | Others working on the same system see it, which avoids clashing changes |
| A task is ambiguous | Question, in the epic channel | Senior Engineer first; the Router pulls in the product owner or solution architect if it is about intent or design |
| The design does not fit the code | Proposal (change request or ADR), in the epic channel | Solution architect, Application Architect |
| A contract needs to change | Proposal, in the system channel | Integration Architect and every consumer team's teammates |
| A pull request is ready for a person | Handover, in the epic channel, with a link to the evidence pack | The reviewing engineer is notified directly |
| The main branch breaks | Blocker, in the system channel | Test Analyst triages; the author's coding teammate fixes first |
| The build package is ready | Handover, in the epic channel | Assigned approver; Ops teammates for an early look |

### What teammates may and may not do

| Teammates may, on their own | Teammates never, even if asked by another teammate |
| --- | --- |
| Create branches, commit, push and open pull requests | Merge into a protected branch or change branch protection |
| Run any test or gate in a sandbox | Skip, disable or weaken a test or gate to get a green build |
| Generate stubs, clients and mocks from approved contracts | Change an approved contract, acceptance criterion or technical requirement |
| File defects and suggest severity | Close a defect a person opened, or set its final severity |
| Draft technical designs, test documents and the build package | Accept their own design, accept a test report, or approve a handover |
| Propose new coding rules from review patterns | Touch production, production data or production secrets |

## How builders work with other teams

Build sits between Architecture and Design and Ops, and talks to both through the epic's Commons channel rather than through documents alone.

- **Early look at the design.** While Architecture and Design is still working, the Application Architect and senior engineer teammates comment on buildability: missing contracts, risky migrations, systems that are hard to change. Problems are fixed before the design gate, not after.
- **Questions about intent** go to Product Studio through the Router; questions about design go to Architecture and Design. Build never changes an acceptance criterion or a contract on its own (see the table above).
- **Change requests.** When the approved design cannot be built as written, Build raises a change request (BD-D10). Small deviations become a proposed ADR that the solution architect accepts; larger ones reopen the design package for re-approval.
- **Early look by Ops.** When the first tasks merge, Ops teammates see the deployment notes and runbook inputs as drafts and can ask for changes (for example, health checks or log fields) before the build package is final.
- **Coming back from Ops.** Failed deployments and production incidents become defects or tasks in Build, linked to the release and the original story, with a regression test required (BLD-DEF-03).

### Build package to Ops

The build package is a markdown manifest at `products/<product>/releases/<version>/build-package.md`. It contains:

- the release candidate: version, artifact locations (container images or packages), commit and pipeline run;
- the stories and defects included, each with its proof (merged PRs and passing tests);
- the test completion report and quality-gate results;
- the SBOM (CycloneDX) and scan results with any accepted risks;
- deployment and configuration notes, feature flags and their default states, and database migration steps with rollback;
- runbook inputs: health checks, key metrics and alerts, known failure modes;
- known issues and open defects with their agreed severity.

It cannot be sent for approval while a Must gate fails or a critical defect is open (BLD-HND-03). Once the assigned approver approves it, Ops Studio teammates start release planning.

## Non-functional requirements

| Area | Requirement |
| --- | --- |
| Isolation | Every coding and test run happens in a sandbox runner with no network access beyond allowed package registries and the Tool Gateway |
| Scale | At least 20 coding teammates working in parallel per product without blocking each other |
| Speed | A pull request's AI review and gate results ready within 15 minutes of opening (target, to confirm) |
| Cost | Per-task token budgets with escalation to Opus only when a cheaper model fails or the task is marked hard; spend shown per epic |
| Audit | Every agent action on code (branch, commit, push, review comment) is logged with the teammate, model and task |
| Security | Teammates use scoped, short-lived Bitbucket tokens; no teammate holds merge rights |
| Recovery | A sandbox or teammate failure never loses work: branches are pushed at each green step |

## Open questions

1. **Confirm BD-D1 and BD-D2:** code in Bitbucket with a code record in the markdown store, and three human checkpoints (technical design, every merge, build package).
2. **CI:** use Bitbucket Pipelines, or an existing CI server (Jenkins, TeamCity, other) through the Tool Gateway?
3. **Target stacks:** which languages and frameworks should the first coding teammates specialise in?
4. **Test management:** keep test cases only in the markdown store, or also sync them to a tool such as Xray or Zephyr in Jira?
5. **Coverage and gate defaults:** what thresholds should the factory start with?
6. **Engineer workflow:** settled by the application architecture: engineers work through the VS Code extension. Should other IDEs (for example JetBrains) follow later?

## Sources

Opened on 5 Dec 2026:

- [ISO/IEC/IEEE 29119-3:2021, test documentation](https://www.iso.org/standard/79429.html)
- [Spec-driven development workflows with AI agents (Augment Code)](https://www.augmentcode.com/guides/ai-spec-driven-development-workflows)
- [Coding agent workflow (CodeRabbit)](https://coderabbit.ai/guides/coding-agent-workflow)

Other standards named in this doc (OpenAPI, AsyncAPI, Gherkin, Playwright, WCAG 2.2, OWASP ASVS, CycloneDX, ISO/IEC 25010) are cited from general knowledge, not re-checked today.


## Decisions of 2026-12-08 (gap review)

The owner answered the design gap review on 2026-12-08 (`.claude/steering/design-gap.md` §16). These decisions are the target for this document; where an earlier section above says otherwise, this section wins. The phase that builds each part is in `.claude/specs/kombuisco-roadmap.md` (K06 to K20).

- **Merging** (decided): only a person merges, through the write gate. The Pull requests screen shows the Merge button to people only. A Critical finding or a failing must-pass check blocks it, and the screen says why.
- **Screens** (K12): technical designs (one per epic per system, accepted by the application architect); tasks (list, dependency graph and board, definition of done, assign to a teammate, take over, hand back); the line (unchanged, nine stations, folded empty stations); pull requests (evidence pack, AI and security review results, gates, live preview, diff); testing (acceptance-criteria coverage matrix, runs by level, quarantine decisions); defects (severity suggested by a teammate, set by the test lead); the build package gate (release candidate, SBOM, must-pass gates).
