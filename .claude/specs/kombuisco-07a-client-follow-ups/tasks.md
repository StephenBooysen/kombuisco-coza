---
type: Task List
title: 'Kombuis K07A: client follow-ups: tasks'
description: The task list and test script for K07A, the follow-ups to the Chrome and VS Code clients.
tags: [kombuisco, specs, kombuisco-07a-client-follow-ups]
---

# Kombuis K07A: client follow-ups: tasks

> **Status: not started.** `[ ]` open · `[~]` in progress · `[x]` done with tests · `[v]` verified by the owner.

- [ ] 1. `kr-context-card` component in `public/kombuisco/components/`, with states (linked, not linked, loading, error). _R2.1_
- [ ] 2. Studio switcher in the side panel, from the person's roles; the queue per studio from the API. _R1.2_
- [ ] 3. Needs you across the studios the person may approve in, with the compact gate card. _R1.3_
- [ ] 4. Context card on Jira, Bitbucket, Target Process and Figma pages; "Link" and "Create" when nothing is linked. _R2.2, R2.3, R7_
- [ ] 5. Quick capture: select text, save as feedback or idea, linked to the record. _R3_
- [ ] 6. VS Code: one container named Kombuis, five tree views with empty states. _R4.1, R4.2_
- [ ] 7. VS Code: command "Open test cases". _R4.3_
- [ ] 8. VS Code status bar: task, teammate, cost; click opens run detail. _R5_
- [ ] 9. Toolbar badge count; the five notification events with their next step. _R6_
- [ ] 10. Extend the client scan: fail on any hardcoded sample name or record in either client. _R8.1_
- [ ] 11. Run `npm run clients:sync`; the stale-copy test passes. _Design: Copies_
- [ ] 12. Load the Chrome build in Edge; run the VS Code extension in the Extension Development Host; record the results. _R9_
- [ ] 13. Root `npm test` green; `npm run test:chrome` green; stop for the owner's review.

**Test script.** Open a Jira issue with a linked story: the side panel shows the story's gate and approvers. Open an unlinked Figma file: the panel offers to link it. Select text on a page and save it as feedback: it appears in the feedback inbox. In VS Code the activity bar shows five views; the status bar shows the running task; "Open test cases" opens the story's cases.
