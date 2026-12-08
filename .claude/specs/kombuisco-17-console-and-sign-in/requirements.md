---
type: Requirements
title: 'Kombuis K17: Factory Console and sign-in: requirements'
description: The Console for admins (settings, access, model routes and budgets, quality-gate defaults, integrations health, sync conflicts, audit log, kill switch) and sign-in in the order local, then Google, then Entra ID.
tags: [kombuisco, specs, kombuisco-17-console-and-sign-in]
---

# Kombuis K17: Factory Console and sign-in: requirements

> **Status: spec written 2026-12-08, not started.** Roadmap K17. Sources: `../../steering/kombuisco-application-architecture.md` (Authentication and access, Conflicts 5); `../../steering/design/gap.md` §12 and §13 (C-O1 to C-O8, X-10); design artboards `C-Settings`, `C-Audit`, `C-Conflicts`, `X-SignIn`. Decisions G7 (local first, then Google) and D4; D3 (web portal for Admin only).

Goal: admins run the factory from one Console, and people sign in with local sign-in first, then Google, and Entra ID later.

## R1. Sign-in

1. SIGN-IN SHALL offer local sign-in first, then Google. Microsoft Entra ID SHALL be added later for the corporate edition, with no change to the order of the other two (G7).
2. THE edition (Standard or Corporate) and the allowed domains or tenant SHALL come from `settings/auth.yaml`. The sign-in screen SHALL show the organisation's name from the settings.
3. Local sign-in SHALL remain available after Google is added.

## R2. Console: settings and access

1. THE Console SHALL show the edition, the sign-in providers and the allowed domains.
2. ACCESS AND ROLES SHALL list each person with their roles and what they approve (all gates, or named gates). Changes are audited.
3. ONLY an Admin SHALL open the Console.

## R3. Model routes and budgets

1. THE routes table SHALL show, per role, the default model, the escalation model and the daily cap. Factory spend this month SHALL show against the monthly budget.
2. A change to a cap SHALL be audited with the person who made it.

## R4. Quality-gate defaults

1. THE Console SHALL hold the default must-pass and should-pass checks for each gate (product package, design package, build package, go-live). A product may override them in its settings, and the override is shown.

## R5. Integrations

1. THE integrations panel SHALL show, for Jira, Bitbucket, Target Process and Figma, the health, the last sync, and the number of conflicts waiting.
2. An integration that is down SHALL show as down with the time since its last sync (K06).

## R6. Sync conflicts

1. A CONFLICT SHALL show both versions side by side, with the merge teammate's proposal and its confidence.
2. A person SHALL use the Jira version, the factory version, the proposal, or edit before saving. The decision is written to the record and to the integration's links, and audited.

## R7. Audit log

1. THE audit log SHALL list every write, approval and setting change, filterable by what, who and record, and SHALL export to CSV.

## R8. Kill switch

1. "STOP EVERYTHING" SHALL stop every run, every engagement (K14) and every rollout (K13). Teammates SHALL finish nothing until an admin resumes. Each stop and resume is audited.

## R9. The web portal and the Platform app

1. THE web portal SHALL be kept for Admin only (D3). Its screens SHALL be the Console's.
2. THE NooblyJS Platform screens (repositories, containers, secrets, members, audit log) SHALL move into the Console, except repositories and containers, which move to Ops (K13). This is a proposal the owner confirms before K17 starts. [PLACEHOLDER: owner confirms the Platform split.]
