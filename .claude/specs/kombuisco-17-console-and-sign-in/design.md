---
type: Design
title: 'Kombuis K17: Factory Console and sign-in: design'
description: The sign-in provider order, the Console screens and their data sources, and the conflict resolution write path.
tags: [kombuisco, specs, kombuisco-17-console-and-sign-in]
---

# Kombuis K17: Factory Console and sign-in: design

> **Status: spec written 2026-12-08, not started.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Sign-in providers

The provider list comes from `settings/auth.yaml`, in order: `local`, `google`, `entra` (the last is off until the corporate edition). The sign-in screen renders the list in that order. Local sign-in stays in the list after Google is added. Google and Entra use the authorisation-code flow with PKCE, as K03 built; the ID token goes to `/v1/auth/session`.

## Console data sources

| Screen | Reads |
| --- | --- |
| Settings | `settings/auth.yaml`, `settings/access.yaml` |
| Access and roles | `settings/access.yaml` (changes written through the store, audited) |
| Routes and budgets | `settings/routes.yaml`, the spend from the event log (`src/services/metrics/`) |
| Quality-gate defaults | `settings/gates.yaml`, with product overrides in `product/products.yaml` |
| Integrations | `system/kombuisco/integrations/<system>/settings.yaml` and `links.md` (K06) |
| Sync conflicts | `system/kombuisco/integrations/<system>/conflicts/*.md` |
| Audit | the daily event log, through the audit reader |
| Kill switch | the shared stop function (K14, K13) |

## Conflict resolution

A decision writes the chosen version to the factory record through the store (a `PATCH` with `If-Match`), writes the links file's last-synced revision on both sides, removes the conflict file, and writes an audit event. If the Jira version is chosen, the outbound write for that field goes through the write gate on the next sync.

## Platform split

The NooblyJS Platform app's pages move into the Console (K17), except repositories and containers, which move to Ops (K13). The routes are kept under `/platform` until K19 for old links.

## Verification

- Sign-in order test: the provider list renders local, then Google; Entra is absent until enabled.
- Conflict test: a decision removes the conflict file, updates the record, and writes one audit event per side.
- Kill-switch test: "Stop everything" stops a run, an engagement and a rollout, and a resumed factory restarts them only on an admin's resume.
