---
inclusion: manual
type: Steering
title: 'KombuisCo: features we lack and the Security capability'
description: 'Comparison with other software factories, the ranked missing features, and the independent Security capability with ethical hacking.'
tags: [kombuisco, steering, target]
---

# KombuisCo: features we lack and the Security capability

> **Status:** Draft v1 · 2026-12-05. **Target design for KombuisCo, not yet built.** Moved from its claude.ai doc
> (https://claude.ai/artifact/F8UF3ECfA1KEefTTyWVnH1) on 2026-12-05; **this file is now the master** and the claude.ai doc is a frozen
> snapshot. Where this differs from what is built, the code is today and this file is the target; the gaps are the phases
> of `.claude/specs/kombuisco-roadmap.md`. What people see says KombuisCo; code identifiers keep their `nooblyjs` names until K17.
> Loaded on demand (`inclusion: manual`): pull it in with `#kombuisco-security-and-gaps` when the work touches it.

---

## Summary

We lack 12 features that the leading software factories now ship, and the four worth building first are agentic security auditing, a self-improvement loop, verify-and-repair loops before a person sees the work, and live previews with agent-driven QA. Our design is already ahead on scope: no other platform covers idea to production with named teammates, per-item approvers, a markdown system of record and an agent message board.

- **Security auditing** is the feature you remembered. It is most likely Factory's Droid Security Review, which threat-models a repo, reviews every PR diff, audits the whole codebase on a schedule, proves each finding is exploitable before reporting it, and can block merges on critical findings. Devin, Tessl, OpenAI Codex Security and Google CodeMender ship similar agents.
- **Self-improvement** is the clearest pattern of late 2026: Warp, Tessl and SWE-AF grade sampled runs against rubrics, then an agent proposes changes to skills and config that a person approves.
- Our existing code already has a security station and a Security app, but on a mock scanner, so the gap is depth, not a blank page.

Decided: the first release builds ranks 1 to 4 in order, starting with an independent Security capability that has its own ethical hacking team, then the Factory Improvement loop. Both reuse services already designed (Sandbox Runners, Registry evaluation suites, Observability, approval gates).

## Platforms compared

Eight software factories were compared in depth, plus three security agents and the leading open source coding agents for reference.

| Platform | Type | Licence and hosting | What stands out |
| --- | --- | --- | --- |
| [OpenHands](https://docs.openhands.dev/sdk/guides/security) | Open source | MIT, fully self-hosted, any model | Agent Canvas runs parallel agents in Git worktrees; a [critic](https://docs.openhands.dev/openhands/usage/agent-canvas/critic) scores success and makes the agent retry; per-action security analyzer |
| [Mastra Factory](https://mastra.ai/blog/announcing-new-capabilities-in-mastra-factory) | Open source | Apache 2.0 (some enterprise features licensed), fully self-hostable | Configurable stages each with skills, tools and approval rules; app previews per change; microVM sandboxes; Slack-native approvals |
| [SuperPlane](https://sdtimes.com/agentic-development/superplane-1-0-an-open-source-software-factory/) | Open source | Apache 2.0, self-hosted, released Oct 2026 | Readiness and verification standards set once per team; kanban with costs and where a person is needed |
| [SWE-AF](https://github.com/agent-field/swe-af) | Open source | Apache 2.0, self-hosted | Three nested control loops with replanning; parallel worktrees; post-PR CI gate that refuses to weaken tests; continual learning across issues |
| [Factory](https://docs.factory.com/automations/security-review.md) | Commercial | Proprietary, on-premises on Enterprise | Droid Security Review; [Missions](https://docs.factory.com/missions/overview) plan milestones and run user-facing QA |
| [Warp Factories](https://docs.warp.dev/factories/how-factories-work/) | Commercial | Proprietary; self-hosted workers, Warp keeps the control plane | Factory defined as code; scorers and [self-improvement proposals](https://www.warp.dev/blog/engineering-self-improving-software-factories) as PRs; benchmarks |
| [Devin](https://docs.devin.ai/release-notes/2026.md) | Commercial | Proprietary, VPC on Enterprise | Managed Devin Bots with own identity and memory; security scans with threat models; autoapprover with shadow mode; DeepWiki |
| [Tessl](https://sdtimes.com/ai-native-software-development/tessl-launches-software-factory-platform-to-support-ai-codings-transition-from-assistance-to-execution/) | Commercial | Proprietary, launched Nov 2026 | Skills combined into self-improving loops, with verifiers and evals; vulnerability remediation loop with Snyk |

Security agents reviewed for the auditing feature: [OpenAI Codex Security (formerly Aardvark)](https://openai.com/index/introducing-aardvark), [Google CodeMender](https://www.helpnetsecurity.com/2026/07/24/google-codemender-ai-agent-code-security/) and [Claude Code security review](https://claude.com/resources/articles/automate-security-reviews-with-claude-code). Coding agents checked but not factories: [GitHub Copilot coding agent](https://blog.github.com/ai-and-ml/github-copilot/whats-new-with-github-copilot-coding-agent/), goose, Cline, Kilo Code, OpenCode and Aider. Harness Cosmos was left out because its public docs are thin.

## Feature comparison

We lead on lifecycle scope, approvals, teammates and collaboration, and trail on security depth, self-improvement, verification loops and previews. "Us" means the design docs plus the existing KombuisCo code; "Not found" means the public docs did not show it.

| Capability | Us | OpenHands | Mastra | SuperPlane | SWE-AF | Factory | Warp | Devin | Tessl |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Lifecycle covered | Idea to production | Ticket to PR | Ticket to PR | Ticket to PR | Goal to PR | Ticket to PR | Intake to merge | Ticket to PR | Ticket to PR |
| Whole platform self-hosted | Yes | Yes | Yes | Yes | Yes | Enterprise only | Workers only | VPC only | Not found |
| Human approval gates | Per item, every handover | Confirm risky actions | Per stage | People decide what ships | No | Plan approval | Spec, questions, merge | Autoapprover rules | Not found |
| Factory defined as versioned config | Partial | No | Yes | Yes | No | Partial | Yes | Partial | Yes |
| Persistent agents with memory and skills | Yes | Partial | Yes | Shared skills | Learning across issues | Custom Droids | Workers + skills | Yes (Bots) | Skills |
| Agent message board | Yes (Commons) | No | Slack threads | No | No | No | No | Bot-to-bot messages | No |
| Agentic security auditing | Partial (mock scanner) | No | No | No | No | Yes | Not found | Yes | Yes (with Snyk) |
| Per-action risk analyzer | Partial (permissions) | Yes | Not found | Not found | Not found | Not found | Not found | Not found | Not found |
| Self-improvement loop | No | No | No | No | Partial | No | Yes | Partial (review analytics) | Yes |
| Critic, self-review, CI repair | Partial (repair station) | Yes (critic) | Not found | Yes | Yes | Yes (QA) | Advisory reviewer | Yes | Verifiers |
| Parallel worktrees with replanning | Partial (task graph) | Yes | Yes | Not found | Yes | Yes (Missions) | Yes | Yes | Not found |
| Live previews and app QA | No | No | Yes | No | No | Yes | Not found | Computer use | No |
| Benchmarks of models and config | Partial (code benchmark) | No | No | No | Yes | No | Yes | No | Evals |
| Generated codebase wiki | Partial (Knowledge) | No | No | No | No | No | No | Yes (DeepWiki) | No |
| Use outside agents as workers | No | Yes | Yes | Yes | Yes | No | Yes | No | Yes |
| Cost and run board | Yes | Partial | Team metrics | Yes | No | Usage limits | Runs page | Analytics | Not found |

## Features we lack, ranked by value

Value weighs how much each feature raises the quality and trust of what the factory ships, against effort given the services already designed. Ranks 1 to 4 are recommended for the first release.

| Rank | Feature | Who has it | Value | Effort | Where it lands in our design |
| --- | --- | --- | --- | --- | --- |
| 1 | Agentic security auditing | Factory, Devin, Tessl, Codex Security, CodeMender | Very high | Medium | Independent Security capability with an ethical hacking team; Sandbox Runners for exploit proofs |
| 2 | Self-improvement loop | Warp, Tessl, SWE-AF | Very high | Medium | Teammate Registry evaluation suites + Observability + Skill Library |
| 3 | Verify and repair before human review | OpenHands, SWE-AF, SuperPlane, Copilot | High | Low | Build Studio stations; Agent Orchestrator |
| 4 | Live previews and agent-driven app QA | Mastra, Factory, Devin | High | Medium | Sandbox Runners; Build and Product Studio gates |
| 5 | Shadow mode and graduated autonomy | Devin | High | Low | Policy and Guardrails; approval gates |
| 6 | Per-action risk analyzer | OpenHands | High | Low | Policy and Guardrails; Tool Gateway |
| 7 | Factory blueprints as versioned config | Warp, Mastra, Tessl | Medium | Medium | Delivery Flow Engine; Factory Console |
| 8 | Parallel worktrees with adaptive replanning | SWE-AF, OpenHands, Factory, Devin | Medium | Medium | Agent Orchestrator |
| 9 | Benchmarks of models, skills and config | Warp, SWE-AF | Medium | Low | Model Gateway; existing code benchmark |
| 10 | Generated codebase wiki with Ask | Devin | Medium | Medium | Knowledge Engine; per-system Senior Engineer teammates |
| 11 | Outside agents as workers (Claude Code, Codex) | Warp, OpenHands, Mastra, SWE-AF | Medium | Medium | Tool Gateway; Teammate Registry |
| 12 | Repository agent-readiness score | Factory | Low | Low | Build Studio onboarding |

### 1. Agentic security auditing

This is the feature Stevie asked about, and the best version is [Factory's Droid Security Review](https://docs.factory.com/automations/security-review.md). What to copy:

- **Threat model first.** A repo threat model file (Factory uses `.factory/threat-model.md`; Devin and [Codex Security](https://openai.com/index/introducing-aardvark) build one automatically) maps the attack surface. For us, Security writes its own threat model from the code and the running system, without starting from the Architecture and Design package.
- **Two modes.** Diff review on every change, tracing data across auth, validation, database, network, file and LLM boundaries; and a scheduled full-codebase audit split across parallel agents.
- **Methods.** STRIDE, OWASP Top 10, OWASP Top 10 for LLM Applications 2025, and supply-chain checks on manifests and lockfiles (typosquatting, install scripts, broad version ranges, newly published packages). The last two matter for an npm-based platform.
- **Prove it before reporting.** Candidates are rechecked for reachability and exploitability; [CodeMender](https://www.helpnetsecurity.com/2026/07/24/google-codemender-ai-agent-code-security/) and Codex Security run a proof-of-concept exploit in a sandbox. Our Sandbox Runners already fit.
- **Severity gates.** Critical (P0) to Low (P3), with a configurable threshold and block-on-critical by default. This maps onto our merge and go-live approvals.
- **Fix and rescan.** A patch is generated, scanned again, then goes to a person, as in Tessl's remediation loop and CodeMender's judge model. Findings carry Triaged, Accepted risk, Fixed and Rejected states, as Devin does.
- **Team rules as a skill.** Repo-specific guidelines in a SKILL.md override the shared method but cannot switch off core safety rules. This matches our Skill Library.

### 2. Self-improvement loop

[Warp](https://www.warp.dev/blog/engineering-self-improving-software-factories) grades about 25% of runs with rubric scorers (code quality, efficiency, verbosity, task and procedure compliance). Every few hours an agent batches failures, finds root causes in transcripts and proposes rewrites of skills and config as reviewable changes with evidence. For us, proposals become markdown change requests to a teammate's skills or memory, approved by that teammate's human owner. Approval outcomes at our gates are a scoring signal no competitor has.

### 3. Verify and repair before human review

Three proven patterns: a critic that scores likely success and sends work back below a threshold (OpenHands: 0.6, up to 3 tries); self-review with the code reviewer before asking a person (Copilot); and a post-PR CI watch that makes bounded fixes and is forbidden from weakening tests (SWE-AF). This cuts the number of packages people reject at gates.

### 4. Live previews and agent-driven app QA

Mastra gives each change an ephemeral environment with a preview link; Factory Missions run user-facing QA on each feature. For us, approvers at the Build gate click a live preview instead of reading a diff, and UX prototypes can be checked against the running app.

### 5 to 12 in brief

- **Shadow mode** (Devin autoapprover): an automated approver posts verdicts without approving; once its verdicts match people's for long enough, the gate owner can promote it. This is a safe path to more autonomy without dropping per-item approval.
- **Per-action risk analyzer** ([OpenHands](https://docs.openhands.dev/sdk/guides/security)): every tool call is rated Low, Medium, High or Unknown by an LLM plus deterministic pattern rules, and risky or Unknown actions wait for confirmation.
- **Blueprints as config**: stages, gates, transitions and teammate assignments held in versioned files, so a team can change its flow through review.
- **Parallel worktrees with replanning**: independent tasks run in isolated Git worktrees; failures trigger split, re-scope or replan of the remaining graph (SWE-AF's three loops).
- **Benchmarks**: run candidate models, skills or settings on the team's own past tasks before switching a teammate's model.
- **Codebase wiki**: a generated, always-current wiki per repo with a question box, feeding the Senior Engineer teammates.
- **Outside agents as workers**: let a teammate run on Claude Code or Codex as its harness while keeping our memory, skills and gates.
- **Agent-readiness score**: rate each repo on tests, build scripts and docs so teams know where autonomy will work.

## Security capability

Security is an independent capability with its own teammates, memory and human owner, and it attacks our software the way an outsider would, so its findings are not shaped by what was designed. It has two parts: continuous code auditing, and an ethical hacking team that tests in white, gray and black box modes.

### Independence rules

- **Own owner and reporting line.** A human Security Lead owns the capability and its teammates. Findings go straight to the item's approver and cannot be edited, downgraded or closed by Build, Ops or Design teammates.
- **Own threat model.** Security builds its threat model from the code and the running system. It reads the Architecture and Design package only afterwards, and reports any gap between design and reality as a finding.
- **Information barrier.** Each testing mode gets only the knowledge it is allowed (table below). Security memory is private and is not shared with builder teammates.
- **Different eyes.** Security teammates run on a different model or provider from the teammates that wrote the code where possible, so they do not share the same blind spots.
- **Private until fixed.** Open findings are posted only to a restricted Commons channel until the fix is verified.
- **Security retests the fix.** A finding closes only when Security, not the builder, confirms the fix.

### Ethical hacking modes

| Mode | What the testers know | What they test | Runs when |
| --- | --- | --- | --- |
| White box | Everything: code, designs, configs, infrastructure as code, test accounts | Deep exploit proofs for code-audit findings, crypto, secrets, authorisation logic, supply chain | Every build package, plus a scheduled full audit |
| Gray box | A normal user account and the public API docs, no code | Privilege escalation, access to other users' data (IDOR), business-logic abuse, session and token handling | Before every go-live, on the preview or staging environment |
| Black box | Only the address of the app, like an outside attacker | Recon, exposed services, injection, authentication bypass, prompt injection against AI features, misconfiguration | Before every go-live and on a schedule against staging |

### Rules of engagement

All testing is authorised and limited to the factory's own systems, because these are real attack techniques.

- **Scope file per product.** Lists the exact hosts, environments and accounts in scope, approved by the Security Lead and the product's approver. Anything not listed is out of bounds.
- **Ephemeral and staging targets by default.** Production is tested only inside a time window the approver signs off, and never with destructive or load tests.
- **Locked-down attack sandboxes.** Hacking tools run in Sandbox Runners whose network egress reaches only in-scope targets.
- **Proof, not damage.** Testers stop at a minimal proof of exploit; no real data is taken beyond what proves the point.
- **Full audit trail and kill switch.** Every action is logged, and the Security Lead or approver can halt a test at once.

### Flow

1. Security writes or refreshes the threat model and scope file for the product.
2. Code auditing reviews every change and runs scheduled full audits (STRIDE, OWASP Top 10, OWASP LLM Top 10, supply chain).
3. The ethical hacking team runs the modes in the table and proves each finding in a sandbox.
4. Findings are rated Critical to Low, deduplicated and sent to Build as work items with reproduction steps and a suggested fix.
5. Critical findings block the merge or go-live; High findings need the approver to accept the risk, with an expiry date.
6. Security retests each fix and closes the finding, then records lessons in its own memory.

### Security teammates

| Teammate | Job |
| --- | --- |
| Security Lead (agent) | Plans engagements, keeps scope files, reports to the human Security Lead |
| Threat Modeller | Builds the threat model from code and the running system |
| Code Auditor | Diff reviews and full audits with exploit validation |
| Supply-chain Analyst | npm manifests, lockfiles, licences, new or suspicious packages |
| White Box Exploit Engineer | Turns code findings into working proofs |
| Gray Box Tester | Tests as a signed-in user for escalation and logic abuse |
| Black Box Red Teamer | Attacks from outside with no inside knowledge |
| Retest Verifier | Confirms fixes and closes findings |

## Where we are already ahead

No platform reviewed matches five parts of our design, so these are worth protecting as the product's edge.

- **Whole lifecycle.** Every competitor starts at a ticket and stops at a PR or merge. We cover product discovery, UX, architecture, build and operations, with the Ops feedback loop sending production signals back as work items.
- **Per-item human approvers at every handover.** Others gate on spec and merge at most; Warp's reviewer verdicts are advisory.
- **Markdown system of record with two-way sync** to Targetprocess, Jira and Bitbucket. Competitors read tickets in and write PRs out.
- **Named teammates with their own model, memory and skills, plus the Commons board.** Devin's Bots (Nov 2026) and bot-to-bot messaging are the nearest match, and they arrived only recently.
- **Fully self-hosted control plane in native Node.js.** Warp keeps its control plane; Factory and Devin need Enterprise plans to run on-premises.

## Next steps and decisions

Stevie decided all three questions on 5 Dec 2026.

- Security auditing is its own independent capability, not shared by Build and Ops, so it is not influenced by what was designed. It includes an ethical hacking team that tests in white, gray and black box modes (see Security capability above).
- Critical findings block a merge or go-live by default; High findings need the item's approver to accept the risk.
- Release order is fixed: ranks 1, 2, 3 and 4 in the first release, in that order, then 5 and 6, in that order.

- [ ] Write detailed Security capability requirements, and add the Build and Ops Studio requirements that hand work to and from Security. The architecture doc now has the Security capability, decision A7 and the Factory Improvement loop.

## Sources

All pages opened 5 Dec 2026.

- [Composio: Best AI software factories in 2026](https://composio.dev/content/best-ai-software-factories)
- [Mastra: 9 best software factory platforms](https://mastra.ai/articles/best-software-factory)
- [Warp: Best software factory platforms 2026](https://www.warp.dev/articles/best-software-factory-platforms-2026)
- [Factory: Droid Security Review docs](https://docs.factory.com/automations/security-review.md)
- [Factory: Missions docs](https://docs.factory.com/missions/overview)
- [Warp: How factories work](https://docs.warp.dev/factories/how-factories-work/)
- [Warp: Engineering self-improving software factories](https://www.warp.dev/blog/engineering-self-improving-software-factories)
- [Mastra: New capabilities in Mastra Factory (18 Nov 2026)](https://mastra.ai/blog/announcing-new-capabilities-in-mastra-factory)
- [SD Times: SuperPlane 1.0](https://sdtimes.com/agentic-development/superplane-1-0-an-open-source-software-factory/)
- [SWE-AF on GitHub](https://github.com/agent-field/swe-af)
- [OpenHands: Security guide](https://docs.openhands.dev/sdk/guides/security)
- [OpenHands: Critic](https://docs.openhands.dev/openhands/usage/agent-canvas/critic)
- [OpenHands: May 2026 product update](https://openhands.dev/blog/openhands-product-update---may-2026)
- [Devin: 2026 release notes](https://docs.devin.ai/release-notes/2026.md)
- [SD Times: Tessl launches software factory platform](https://sdtimes.com/ai-native-software-development/tessl-launches-software-factory-platform-to-support-ai-codings-transition-from-assistance-to-execution/)
- [DevOps.com: Tessl adds reusable loops](https://devops.com/tessl-adds-reusable-loops-to-ai-software-factory-platform)
- [OpenAI: Introducing Aardvark (now Codex Security)](https://openai.com/index/introducing-aardvark)
- [Help Net Security: Google CodeMender](https://www.helpnetsecurity.com/2026/07/24/google-codemender-ai-agent-code-security/)
- [Claude: Automate security reviews with Claude Code](https://claude.com/resources/articles/automate-security-reviews-with-claude-code)
- [GitHub: What's new with Copilot coding agent](https://blog.github.com/ai-and-ml/github-copilot/whats-new-with-github-copilot-coding-agent/)
- [AAIF: goose distributed teammate ecosystem](https://aaif.io/blog/how-goose-is-building-a-distributed-ai-teammate-ecosystem)
- [We The Flywheel: Open-source AI coding agents 2026](https://wetheflywheel.com/en/guides/open-source-ai-coding-agents-2026/)


## Decisions of 2026-12-08 (gap review)

The owner answered the design gap review on 2026-12-08 (`.claude/steering/design-gap.md` §16). These decisions are the target for this document; where an earlier section above says otherwise, this section wins. The phase that builds each part is in `.claude/specs/kombuisco-roadmap.md` (K06 to K20).

- **Findings:** a High risk accepted by the item's approver **expires** (D11, decided). The expiry date is required, and the risk is accepted again when it lapses. A Critical finding blocks the merge and the go-live with no expiry.
- **Screens** (K14): overview (open findings by severity and product, engagements running, items blocked by Critical findings); findings (triaged, accepted risk, fixed, rejected; proof, reproduction, suggested fix, retest); engagements (white, gray and black box, scope, live log, budget, halt as the kill switch); threat models (built from code and the running system, with gaps against the design); scope files (in and out of scope, approved by the Security Lead and the product's approver).
