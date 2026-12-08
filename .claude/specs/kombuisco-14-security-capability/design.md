---
type: Design
title: 'Kombuis K14: Security capability: design'
description: The records for findings, engagements, threat models and scope files, the expiry job for accepted High risk, and the kill switch.
tags: [kombuisco, specs, kombuisco-14-security-capability]
---

# Kombuis K14: Security capability: design

> **Status: spec written 2026-12-08, not started.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Records (under `security/`)

| Record | Folder | Notes |
| --- | --- | --- |
| Finding | `findings/<id>.md` | `severity`, `status`, `proof`, `reproduction`, `suggested_fix`, `retest`, `risk_acceptance` |
| Risk acceptance | `findings/<id>/acceptance.md` | `approver`, `reason`, `expires_on`, `status` (active, lapsed) |
| Engagement | `engagements/<id>.md` | `mode`, `scope` (scope file id), `target`, `status`, `budget`, `teammate`, `log` |
| Threat model | `threat-models/<product>.md` | `built_from`, `built_at`, `gaps` |
| Gap | `threat-models/<product>/gaps/<id>.md` | `area`, `source`, `finding`, `status`, `task` |
| Scope file | `scope/<id>.md` | `targets` (in or out), `approvals` (Security Lead, product approver) |

The risk acceptance is a separate record so that its expiry and its history are kept when a finding is retested.

## Expiry job

A scheduled job, run by the factory's clock (`host.clock`, never `Date.now()`), reads the active risk acceptances. On the expiry date it sets the acceptance to lapsed, returns the finding to Triaged, posts to the affected item's Commons channel, and blocks the affected gate. It runs once a day and at start-up, so a restart cannot skip a lapse. The rule is tested with the dev clock.

## Kill switch

The kill switch is one function, shared with the factory-wide "Stop all runs" (K08). For an engagement it revokes the engagement's teammate token, cancels its sandbox runs, and sets the engagement to halted. The same switch halts rollouts (K13). Each halt is an audit event.

## Scope and sandboxes

A sandbox runner for an engagement gets an egress allow-list built from the scope file's in-scope hosts only. A host outside the list is unreachable from the sandbox, by network policy, not by the teammate's word.

## Verification

- Expiry test: an accepted High risk with an expiry date lapses on that date with the dev clock; the finding returns to Triaged and the gate blocks.
- A Critical finding cannot be accepted at all.
- Kill-switch test: a halted engagement's token is refused and its sandbox runs stop.
- Scope test: a start without an approved scope file is refused.
