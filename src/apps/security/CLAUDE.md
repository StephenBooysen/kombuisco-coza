---
type: Agent Instructions
title: CLAUDE.md
description: Guidance for Claude Code in this repository.
tags: [nooblyjs-ai-security]
---

# CLAUDE.md

Guidance for Claude Code in this repository.

`nooblyjs-ai-security` is NooblyJS's **Security** app (root roadmap Phase 19, root `product.md` §3.5): its screens (a UI
module in the NooblyJS frame), its API at `/security/api/v1`, **threat models**, **findings**, the **risk register** and
**policies**. It scans every Software Factory run through its **scanner adapter** (none until a scanner is
approved, roadmap CHG-010: scanning is Unavailable). Progress is tracked in the one roadmap, `../../../.claude/specs/kombuisco-roadmap.md`; How it was built: `../../../.claude/phases/phase-19-summary.md` (the spec went with the old documents, D1).

## Part of NooblyJS (read first)

This repo is hosted by **NooblyJS** (`../../..`) at `/security` (rail label Security, icon `key`, between
Factory and Infra). Before changing how it starts, serves pages, signs people in, stores data, emits events or scans
anything, read `.claude/steering/kombuisco.md` (the shared rules, imported below: the solution root owns them, with the hosted-app contract) and `.claude/steering/structure.md` (this repo's
layout). Where anything here conflicts with NooblyJS, NooblyJS wins.

@.claude/steering/kombuisco.md

## Commands

```bash
npm start      # from the solution root: NooblyJS, with Security at /security
node --test "src/apps/security/test/**/*.test.js"   # from the solution root (offline, the tests' fake scanner in `test/fixtures/fake-scanner.js`, a stand-in host); npm run test:apps runs every app
npm run seed   # from the solution root: the host's seed; this app's seed() runs on the host's first start with an empty data/security/ (npm run seed -- --reset starts the story again)
```

The roadmap's test script runs in the real app as `../../../test/security.test.js` (Security, the Software
Factory and Digital Teammates hosted).

## Rules this code keeps

- **People decide, agents draft.** Accepting a threat model needs `accept-threat-model` (Architect, Owner); accepting a
  risk needs `accept-risk` for low and medium, an Owner for high and critical. An agent is refused `people_only` and
  the refusal audited, even with an Owner's role.
- **A threat model's approval is the lifecycle engine's** `threat-model` approval: decided here or on Home · Approvals,
  the same rules run (`services.decideApproval`), and the approval is recorded once.
- **Closing a finding needs proof**: only the scan of the run made for it (`request.noobly.findingId`), no longer
  finding it, closes it. There is no "close" button.
- **Environments are scanned too** (Phase 21): `scanEnvironment` (DAST, the image scan) runs as one of an environment's
  suites for the Factory's Test section; its findings are linked to the environment, the preview's pull request and
  its story, and the suite fails at `environmentScans`' level (default high).
- **Nothing pretends to be a real scan** (CHG-009). With no scanner, scanning is Unavailable on Findings and Policies,
  a run's security gate is skipped (never passed), and an environment's scan suite is skipped; an unknown
  `SECURITY_SCANNER` is refused at start.
- **Time is the host's clock** (`host.clock`): fix-by dates and risk expiries move with NooblyJS's dev clock. Never
  `Date.now()` for them.
- **Policies are data** (`data/security/policies.yaml`); every value there is a Phase 19 default `[CONFIRM]`.

This app is part of NooblyJS, **one solution** (`nooblyjs-apps-ai-factory/`; the solution root is `../../..`): it has no `package.json` of its own and no standalone server. Its dependencies are in the root `package.json` (`nooblyjs-core` as `file:../../nooblyjs-core`), and its tests run from the root.
