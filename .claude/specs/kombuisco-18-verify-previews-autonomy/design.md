---
type: Design
title: 'Kombuis K18: Verify, repair, previews, QA and autonomy: design'
description: How verify and repair stations, preview environments, the QA teammate, shadow verdicts and the risk analyzer fit into the runs and the gates.
tags: [kombuisco, specs, kombuisco-18-verify-previews-autonomy]
---

# Kombuis K18: Verify, repair, previews, QA and autonomy: design

> **Status: spec written 2026-12-08, not started.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Stations

The line already has the verify and repair stations (K12). K18 defines what they run and what they write:

- **Verify** runs the check suites in a sandbox runner and writes one result record per suite on the run.
- **Repair** is a coding teammate's run on the same branch, with the failing suite's output as its input. Its commit is tagged `repair` so it is visible. Attempts are counted on the run; the limit is set per product.

## Previews

A preview is an environment record (K13) with `kind: preview` and the pull request id. It is created when the pull request opens, on the accelerator's local VM, and destroyed on merge or close. The preview's URL is written to the pull request's code record.

## Shadow verdicts

An automated approver writes a verdict record beside each item (`verdict`, `reasons`, `model`). The comparison job matches verdicts with the people's decisions on the same item and keeps a running agreement rate per gate. Promotion is a decision by the gate owner, recorded; promotion widens only what the verdict may do (suggest a route), never the approval.

## Risk analyzer

Each tool call passes a rule table first (a list of patterns for writes outside the sandbox, network calls to unlisted hosts, secret-shaped strings, deletions). A call that the rules do not classify goes to a model, which returns one of the four ratings. High and Unknown calls create a confirmation request on the run; the run waits.

## Verification

- A repair test: a failing contract check starts repair; the repair commit is tagged; after the last attempt the run waits for a person.
- A preview test: the preview is removed on merge.
- Shadow test: a verdict that differs from the decision lowers the agreement rate; promotion is refused below the threshold.
- Risk test: a High call waits; a Low call runs.
