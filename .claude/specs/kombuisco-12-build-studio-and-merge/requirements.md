---
type: Requirements
title: 'Kombuis K12: Build Studio and the merge write: requirements'
description: Technical designs, tasks, the line, run detail, pull requests with the merge write for people through the gate, testing, defects and the build package gate.
tags: [kombuisco, specs, kombuisco-12-build-studio-and-merge]
---

# Kombuis K12: Build Studio and the merge write: requirements

> **Status: spec written 2026-12-08, not started.** Roadmap K12. Sources: `../../steering/kombuisco-build-studio.md` (BD-D2, Review and merge, Testing, Quality gates); `../../steering/design/gap.md` §7 (B-01 to B-10); design artboards `B-TechDesigns`, `B-Tasks`, `B-PullRequests`, `B-PR`, `B-PRBlocked`, `B-Testing`, `B-Defects`, `RunDetail`, `Runs`, `Inbox`, `Campaigns` (not carried: decision G9). Decision G2 (people may merge through the gate, 2026-12-08); D10.

Goal: the build runs from accepted technical designs to merged code, with people merging and teammates never merging.

## R1. Technical designs

1. A TECHNICAL DESIGN SHALL exist per epic per system, written by a coding teammate from the approved design package, with the template sections (scope, API and events, data and migrations, test approach, rollout and flags).
2. THE application architect SHALL accept a technical design. Accepting is the only in-team check a person must make before tasks start.

## R2. Tasks

1. TASKS SHALL be pull-request sized, with dependencies, an assignee (a teammate or a person), and a definition of done.
2. THE tasks screen SHALL show a list, a dependency graph and a board. Independent tasks SHALL run in parallel on separate sandboxes.
3. A person SHALL assign a task to a teammate, take it over, or hand it back. Each action is audited.
4. THE definition of done SHALL include acceptance criteria covered by tests, the contract test passing, and the AI and security reviews complete.

## R3. The line

1. THE line SHALL show runs by station: queued, triage, spec, approve, build, verify, review, security, repair. Empty stations SHALL fold so work in progress gets the room. A "Finished today" column SHALL list runs done today.
2. A run card SHALL show its station, its model, its cost so far and the "Needs you" marker.
3. "Stop all runs" SHALL stop every run and be audited.

## R4. Run detail

1. THE run detail SHALL show a station stepper with the cost per station, the agents and models per station, live output, checks, and artifacts.
2. A person SHALL retry from a station, and approve the spec when the run waits for it.

## R5. Pull requests and the merge write (G2)

1. THE pull requests screen SHALL list pull requests waiting for review, with the evidence pack, the AI review and the security review results, the gate results, the live preview link and the diff (inline or side by side).
2. A PERSON SHALL merge a pull request from the screen, through the write gate. **Teammates and services SHALL NEVER merge**, from any client.
3. THE merge SHALL be refused, and the screen SHALL say why, while any of these holds: a Critical finding is open against the change; a must-pass gate fails; the review is not complete; the approver has not approved the build package where the branch requires it.
4. EVERY merge SHALL be audited with the person as actor, the pull request, the commit it merged, and the gate results at the time.
5. THE merge SHALL be sent only when the Owner's switch for Bitbucket is on (`DEVTOOLS_WRITES=true`, the system set to Send, and a write token set). With the switch off, the merge is recorded in the outbox and the screen shows it as not sent.
6. A merge SHALL NOT delete a branch in the first build. Branch deletion is a separate decision.

## R6. Testing

1. THE testing screen SHALL show the test plan, an acceptance-criteria coverage matrix (criteria by unit, integration, end-to-end and manual), runs by level, and the flaky tests waiting for a tester.
2. A flaky test SHALL be quarantined only by a tester's decision. The screen SHALL show the failure rate and the decision.

## R7. Defects

1. A DEFECT SHALL link to its story, its test and the failing run.
2. A teammate SHALL suggest the severity; the test lead SHALL set it. The screen SHALL show both.
3. A defect from production SHALL show the incident it came from, and when it ships, the fix SHALL be traced back to the incident (K13).

## R8. Build package gate

1. THE build package gate SHALL use the K05 card. It SHALL list the release candidate, the test completion report, the SBOM, the deployment notes and the gate results.
2. A Critical finding or a failing must-pass gate SHALL block it, and the blocked reason SHALL show on the gate.

## R9. Data

1. Records SHALL live in `build/` (technical designs, tasks, defects, test plans) and in the repositories (code). The factory folder holds the code records that link each work item to its repository and pull request. Screens read the records through the API.
