---
type: Agent Instructions
title: CLAUDE.md
description: Guidance for Claude Code in this repository.
tags: [nooblyjs-ai-operations]
---

# CLAUDE.md

Guidance for Claude Code in this repository.

`nooblyjs-ai-operations` is NooblyJS's **Operations** app (root roadmap Phases 22–23, root `product.md` §3.7): its
screens (a UI module in the NooblyJS frame) and its API at `/operations/api/v1`. **Part 1 (Phase 22)** is releases and
deployments: a release is one feature, released on its own once all its stories have passed Test, with an evidence
pack, release notes, a rollout and a rollback; two people give its deploy approval; the **deployer adapter** (none until
a deployment tool is chosen, roadmap CHG-013: deploying is Unavailable) applies it through Infrastructure. **Part 2 (Phase 23)** is operate and learn:
the item's quality attributes become **SLOs** with error budgets once its first release is live (the **monitoring
adapter**, none until a platform is chosen, roadmap CHG-014: monitoring is Unavailable), alerts go to on call in Teams (NooblyJS's `oncall`), **incidents**
raise a signal on the Product board and get the SRE agent's post-incident review, accepted into Knowledge, and the
**outcome review**, due 30 days after the first release, closes the item through the lifecycle's approval. Progress is
tracked in the one roadmap, `../../../.claude/specs/kombuisco-roadmap.md`; how they were built is in `../../../.claude/phases/phase-22-summary.md` and `phase-23-summary.md` (their specs went with the old documents, D1).

## Part of NooblyJS (read first)

This repo is hosted by **NooblyJS** (`../../..`) at `/operations` (rail label Ops, icon `upload`). Before
changing how it starts, serves pages, signs people in, stores data, emits events or deploys anything, read
`.claude/steering/kombuisco.md` (the shared rules, imported below: noobly owns them, and the hosted-app contract is in `.claude/steering/kombuisco.md`) and `.claude/steering/structure.md` (this repo's layout).
Where anything here conflicts with NooblyJS, NooblyJS wins.

@.claude/steering/kombuisco.md

## Commands

```bash
npm start      # from the solution root: NooblyJS, with Operations at /operations
node --test "src/apps/operations/test/**/*.test.js"   # from the solution root (offline, the tests' fake deployer and monitor in `test/fixtures/`, a stand-in host); npm run test:apps runs every app
npm run seed   # from the solution root: the host's seed; this app's seed() runs on the host's first start with an empty data/operations/ (npm run seed -- --reset starts the story again)
```

The roadmaps' test scripts run in the real app as `../../../test/release.test.js` and `operate.test.js`
(the Factory, Teammates, Infrastructure, Security, Operations and, for Phase 23, Knowledge hosted).

## Rules this code keeps

- **Production changes only through a release.** Infrastructure refuses anything else and checks the release's
  `deploy` approval itself before the deployer's change lands (I10).
- **Two different people approve a deploy**, each with `deploy-production`, for themselves or on someone's behalf; an
  agent never. The approval is the lifecycle engine's (`ref.app: operations`): Home · Approvals and this app decide it
  the same way (`services.decideApproval`).
- **A release can't carry an open high or critical finding** without an accepted risk (Security's).
- **Nothing pretends to be a real deployment** (CHG-009). With no deployer, deploying is Unavailable on every page and
  on Policies, and a deploy or rollback is refused (503 `deployer_unavailable`); an unknown `OPERATIONS_DEPLOYER` is
  refused at start. The tests' fake is `test/fixtures/fake-deployer.js`.
- **Jira and Bitbucket writes go through NooblyJS's write gate** (`host.service('devtools').release.record`), never
  directly; while the gate is closed they are recorded, not sent.
- **Nothing pretends to watch production** (CHG-009). With no monitor, SLOs, outcome reviews and Policies say
  monitoring is Unavailable, no budget is read and no alert raised; an unknown `OPERATIONS_MONITOR` is refused at start.
  Burning a budget by hand is the tests' fake monitor's (`test/fixtures/fake-monitor.js`).
- **People resolve incidents, accept reviews and decide outcome reviews** (`draft`; `approve` for the outcome review,
  also on someone's behalf); the SRE agent drafts.
- **Closing an item withdraws what was never released**: the lifecycle withdraws its stories not yet in Operate when
  its outcome review is approved; the review lists them first.
- **Time is the host's clock** (`host.clock`): an outcome review is due on it (`clock.moved` sweeps).

This app is part of NooblyJS, **one solution** (`nooblyjs-apps-ai-factory/`; the solution root is `../../..`): it has no `package.json` of its own and no standalone server. Its dependencies are in the root `package.json` (`nooblyjs-core` as `file:../../nooblyjs-core`), and its tests run from the root.
