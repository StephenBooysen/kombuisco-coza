---
type: Design
title: 'Kombuis K12: Build Studio and the merge write: design'
description: The record types, the line, the merge write through the Bitbucket write gate, its refusal checks and its audit record.
tags: [kombuisco, specs, kombuisco-12-build-studio-and-merge]
---

# Kombuis K12: Build Studio and the merge write: design

> **Status: spec written 2026-12-08, not started.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Record types (under `build/`)

| Record | Folder | Notes |
| --- | --- | --- |
| Technical design | `technical-designs/<epic>--<system>.md` | `epic`, `system`, `status` (Draft, Accepted), `accepted_by`, sections |
| Task | `tasks/<id>.md` | `epic`, `technical_design`, `assignee`, `depends_on`, `done_when` (criteria) |
| Test plan | `testing/plans/<epic>.md` | criteria coverage, levels |
| Test case | `testing/cases/<id>.md` | `criterion`, `level`, `status` |
| Quarantine decision | `testing/quarantine/<id>.md` | `test`, `failure_rate`, `decision`, `decided_by` |
| Defect | `defects/<id>.md` | `story`, `test`, `run`, `severity_suggested`, `severity_set`, `incident` |
| Code record | `code/<work-item>.md` | `repo`, `branch`, `pull_request`, `merged_commit` (filled on merge) |

## The line

The line reads runs from the factory's run store (K02) and the Factory's existing board, which already has the nine stations. K12 adds folding of empty stations, the "Finished today" column and the run detail's cost per station (from the run's station records).

## The merge write

The merge is a new write kind in the write gate (`src/services/devtools/writes.js`): `bitbucket.pullRequest.merge`. It is the only write that changes a protected branch, and it is treated differently from the other writes.

```mermaid
sequenceDiagram
  participant P as Person (Approver or Contributor with merge permission)
  participant S as Pull requests screen
  participant A as Factory API /v1
  participant G as Write gate
  participant B as Bitbucket
  P->>S: Merge
  S->>A: POST /v1/pull-requests/{id}/merge (If-Match)
  A->>A: check actor is a person; check refusals (R5.3)
  A->>G: merge request with evidence snapshot
  alt gate closed (DEVTOOLS_WRITES off or system not Send)
    G-->>A: recorded in outbox, not sent
  else gate open
    G->>B: merge (token from the environment)
    B-->>G: merged commit
  end
  A->>A: audit: actor, PR, commit, gate results
  A-->>S: status
```

**Who may merge.** The actor must be a person with the `merge` permission in `settings/access.yaml`. A teammate's or a service's token is refused at the API, before the gate, whatever the request says (K03-6).

**What is refused.** The API refuses the merge while any of these hold: a Critical finding is open against the change; a must-pass gate fails; the AI or security review is not complete; the build package is not approved where the branch needs it. The refusal names the check.

**Evidence snapshot.** The request carries the gate results as they were when the person pressed Merge. The audit record keeps them, so the merge can be explained later.

**No branch deletion.** The write does not delete a branch. A separate decision is needed for that.

## Tests

- The gate with `DEVTOOLS_WRITES` unset records the merge in the outbox and sends nothing (test fixtures; no real fetch).
- A teammate token calling the merge endpoint gets a refusal before the gate.
- A Critical finding, a failing must-pass check, or an incomplete review each refuse the merge and name the check.
- The audit record holds the actor, the commit and the gate results.
