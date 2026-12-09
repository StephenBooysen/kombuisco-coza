---
type: Requirements
title: 'Kombuis K14: Security capability: requirements'
description: "The independent Security capability: overview, findings with the expiry rule for accepted High risk, ethical hacking engagements with a kill switch, threat models, and scope files."
tags: [kombuisco, specs, kombuisco-14-security-capability]
---

# Kombuis K14: Security capability: requirements

> **Status: spec written 2026-12-08, not started.** Roadmap K14. Sources: `../../steering/kombuisco-security-and-gaps.md` (Security capability, Independence rules, Ethical hacking modes, Rules of engagement); `../../steering/kombuisco-architecture.md` (A7); `../../steering/design-gap.md` §9 (S-01 to S-07); design artboards `S-Overview`, `S-Findings`, `S-Engagements`, `S-ThreatModels`, `S-ScopeFiles`, `SP-Approvals`. Decision G3 (expiry) and D11.

Goal: security is a capability of its own. Its teammates and its ethical hacking team test the product under a signed scope, and Critical findings block delivery.

## R1. Overview

1. THE overview SHALL show open findings by severity and by product, the engagements running, and the items blocked by Critical findings.
2. ITEMS blocked by a Critical finding SHALL link to the block (the pull request, the build package, or the go-live).

## R2. Findings

1. A FINDING SHALL have a severity (Critical, High, Medium, Low), a status (Triaged, Accepted risk, Fixed, Rejected), proof of exploit, reproduction steps, a suggested fix, and a retest result.
2. A Critical finding SHALL block the merge and the go-live with no exception (D11).
3. **A HIGH RISK ACCEPTED BY AN APPROVER EXPIRES (decision G3, 2026-12-08).** Accepting a High risk SHALL need an approver of the affected item, a reason, and an expiry date. The acceptance SHALL lapse on that date. When it lapses the finding returns to Triaged, the affected item is blocked until the risk is accepted again, and the Security Lead and the approver are notified.
4. A person SHALL request a retest. A retest result SHALL update the finding's status.
5. OPEN findings SHALL be visible only to permitted people. The Security teammates may read them; they may not accept a risk.

## R3. Engagements

1. AN ENGAGEMENT SHALL be an ethical hacking run in one of three modes: white box (full knowledge), gray box (a user account only), black box (the address only), against in-scope preview or staging targets.
2. AN ENGAGEMENT SHALL start only with an approved scope file (R5), and only the Security Lead may start it.
3. A RUN SHALL show its scope, target environment, live log, budget and status. Its teammate (the Security Tester) SHALL be visible with its model and state.
4. THE KILL SWITCH SHALL halt every request from the engagement's teammate immediately and revoke its staging credentials. Halting SHALL be audited.
5. Hacking tools SHALL run only in sandbox runners whose network egress reaches only the in-scope targets.

## R4. Threat models

1. A THREAT MODEL SHALL be built from the code and the running system, and compared with the design's STRIDE model (K11).
2. GAPS SHALL be listed with the area, the source (code, running system, or design), the finding and its status. A gap SHALL link to its task.
3. A person SHALL rebuild a threat model on demand.

## R5. Scope files

1. A SCOPE FILE SHALL list the hosts, accounts and environments in scope and out of scope, with their type.
2. A scope file SHALL be approved by the Security Lead and by the product's approver before an engagement starts. An edit after approval SHALL need the approvals again.

## R6. Security teammates

1. The Security Tester teammates SHALL work under the same rules as other teammates: they propose, never approve, never accept a risk, and never merge (D10).
2. Their budgets and models SHALL be set as for any teammate, in the Console (K17).

## R7. Access

1. THE Security Lead SHALL be named in `settings/access.yaml` with the Security Lead and Approver roles (D11, decided 2026-12-06).
