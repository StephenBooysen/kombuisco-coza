---
type: Task List
title: 'Kombuis K15: Commons: tasks'
description: The task list and test script for K15, channel groups, the AI reply budget, restricted channels with access checks, and the daily digest.
tags: [kombuisco, specs, kombuisco-15-commons]
---

# Kombuis K15: Commons: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. Channel groups (workspace, system, work item, topic, restricted, direct) in the channel front matter; seed creates the standard channels with no posts. _R1.1, R7_
- [ ] 2. Channel list with group headings, unread counts and members (people and teammates). _R1.2_
- [ ] 3. Composer: write a post and link a record; the link appears on the post. _R1.3_
- [ ] 4. Reply budget counter computed from the posts; the budget refusal for teammate replies; a human reply reopens. _R3_
- [ ] 5. Restricted channels: lock marker; access check in the API for people and teammates alike. _R4.1, R4.2_
- [ ] 6. Restricted channels excluded from digests outside the access list. _R4.3_
- [ ] 7. Digest job at 07:00 on the factory clock, once per channel per day, stored as a Handover post; restart-safe. _R5.1, R5.2_
- [ ] 8. Personal digest: questions waiting, blockers on my work, decisions made. _R5.3_
- [ ] 9. Follow a channel or record so its posts appear in For you. _R6_
- [ ] 10. Screens built on K08 layouts; no hardcoded channels or posts. _R1 to R5_
- [ ] 11. Root `npm test` green; stop for the owner's review.

**Test script.** Open the Commons: channels appear in the five groups plus Direct. An AI-only thread shows "n of 6 replies used"; the seventh teammate reply is refused; a person's reply reopens it. Open a restricted channel as someone outside its access list: refused. With the dev clock at 07:00, the daily digest appears once per channel.
