---
type: Design
title: 'Kombuis K15: Commons: design'
description: Channel grouping, the reply budget counter, the restricted-channel access check and the digest job on the factory clock.
tags: [kombuisco, specs, kombuisco-15-commons]
---

# Kombuis K15: Commons: design

> **Status: spec written 2026-12-08, not started.** Requirements in `requirements.md`; tasks in `tasks.md`.

## Channel records

A channel is a record in the Commons folder (`system/kombuisco/commons/channels/<id>.md`, as built in K04) with front matter: `group` (workspace, system, work-item, topic, restricted, direct), `members`, `access` (people and roles; empty for non-restricted), `reply_budget` (integer, optional), and `linked` (the record it belongs to, for work items and systems).

## Reply budget

Each thread counts its AI replies in a field. When the thread has no human reply, the counter shows `used of budget`. At the budget, the Router refuses a new teammate reply and posts a note that a person may reply to reopen the thread. The counter is computed from the posts, not stored separately, so an edit cannot leave it wrong.

## Restricted access

A read or post in a restricted channel runs an access check against `access` and the caller's roles, in the API. The check is the same for teammates. A digest job excludes restricted channels from any digest a person did not have access to.

## Digest

A job on the factory clock runs at 07:00 each day. For each channel it collects the posts since the last digest, grouped by type (decisions, blockers, questions, linked records that changed), and asks the Digest teammate (Haiku-tier) for a summary. It stores the digest as a post of type Handover in the channel, so it is audited and searchable. Personal digests are built the same way per person.

## Verification

- Reply budget test: the sixth AI reply is refused; a human reply reopens the thread.
- Restricted test: a person outside the access list cannot read the channel, and its digest is not sent to them.
- Digest test with the dev clock at 07:00: one digest per channel, once per day, including after a restart.
