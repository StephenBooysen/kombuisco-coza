---
type: Requirements
title: 'KombuisCo K12 — Security capability: requirements'
description: 'The requirements for the independent Security capability: its own threat model, scope files, code auditing, the three ethical hacking modes, findings, gates and retests.'
tags: [kombuisco, specs, kombuisco-12-security-capability]
---

# KombuisCo K12 — Security capability: requirements

> **Status: spec written 2026-12-05, not started.** Roadmap item K12 in `../kombuisco-roadmap.md`, rank 1 of the first release. Depends on D9 and D11.
> Sources: `../../steering/kombuisco-security-and-gaps.md` (ranks, Security capability, independence rules, ethical hacking modes, rules of
> engagement, flow, teammates); `../../steering/kombuisco-architecture.md` (A7, "Security capability"); `../../steering/design/KOMBUISCO-DESIGN-BRIEF.md` §9.7.
> Today the Security app (`src/apps/security/`) has repositories, routes, a mock scanner and seed data (Phase 19). It has no scope files and no ethical hacking modes.

Goal: security tests the factory the way an outsider would, is not steered by the design, is authorised for exactly what it may touch, and
blocks what is Critical.

## R1 — Independence

1. SECURITY SHALL have a named human Security Lead who owns the capability and its teammates.
2. FINDINGS SHALL go straight to the item's approver. Build, Ops and Design teammates SHALL NOT edit, downgrade or close them.
3. SECURITY SHALL build its own threat model from the code and the running system. It SHALL read the Architecture and Design package only
   afterwards, and report any gap between design and reality as a finding.
4. SECURITY MEMORY SHALL be private and SHALL NOT be shared with builder teammates.
5. SECURITY TEAMMATES SHALL run on a different model or provider from the builders where possible.
6. OPEN FINDINGS SHALL be visible only in the restricted Commons channel until a Security retest closes them (K04).

## R2 — Scope

1. EACH PRODUCT SHALL have a scope file listing exact hosts, environments and accounts, approved by the Security Lead and the product's approver.
2. ANYTHING not listed SHALL be out of bounds, and a test against it SHALL be refused before it starts.
3. PRODUCTION SHALL be tested only inside a time window the approver signs off, and never with destructive or load tests.

## R3 — Code auditing

1. EVERY change SHALL be reviewed for its security impact, tracing data across auth, validation, database, network, file and LLM boundaries.
2. A SCHEDULED full-codebase audit SHALL run in parallel parts, with STRIDE, OWASP Top 10, OWASP LLM Top 10 and supply-chain checks
   (typosquatting, install scripts, broad version ranges, newly published packages) on manifests and lockfiles.
3. A CANDIDATE finding SHALL be rechecked for reachability and exploitability before it is reported.

## R4 — Ethical hacking modes

1. WHITE BOX SHALL have full knowledge (code, designs, configuration, infrastructure as code, test accounts) and run on every build package
   and on a schedule.
2. GRAY BOX SHALL have a normal user account and the public API docs, and test privilege escalation, access to other users' data and
   business-logic abuse, before every go-live, on preview or staging.
3. BLACK BOX SHALL have only the address, and test recon, exposed services, injection, authentication bypass, prompt injection and
   misconfiguration, before every go-live and on a schedule against staging.

## R5 — Proof, not damage

1. EXPLOIT proofs SHALL run in attack sandboxes whose network reaches only in-scope hosts.
2. TESTERS SHALL stop at a minimal proof. No real data beyond what proves the point SHALL be taken.
3. EVERY action SHALL be logged, and the Security Lead or the approver SHALL be able to halt a test at once (kill switch).

## R6 — Findings

1. FINDINGS SHALL be rated Critical, High, Medium or Low, deduplicated, with reproduction steps and a suggested fix.
2. FINDING STATES SHALL be Triaged, Accepted risk, Fixed and Rejected.
3. A FIX SHALL be generated, scanned again, and put to a person.

## R7 — Gates

1. A CRITICAL finding SHALL block a merge and a go-live by default (D11).
2. A HIGH finding SHALL need the item's approver to accept the risk. An accepted High risk is permanent (D11): it stays on the record and is visible in the approver's inbox.

## R8 — Retest

1. A FINDING SHALL close only when Security, not the builder, retests the fix and confirms it.
2. THE retest result SHALL be recorded on the finding and in Security's own memory.
