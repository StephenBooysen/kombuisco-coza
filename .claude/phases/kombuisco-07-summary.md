---
type: Phase Summary
title: 'KombuisCo K07: Clients (Chrome extension and VS Code extension), summary'
description: 'The summary of KombuisCo K07: the Chrome side panel with context lookup, the compact gate, notifications and the full-tab pages; the VS Code extension with its view, commands, webviews, status bar and sign-in; the Factory API routes the clients needed; the shared client library and its copies; the decisions, what is not done, and the tests.'
tags: [kombuisco, phases, kombuisco-07-clients]
---

# KombuisCo K07: Clients, summary

> **Built 2026-12-06 and 2026-12-07, waiting for the owner's review.** Spec: `.claude/specs/kombuisco-07-clients/`.
> Roadmap: `.claude/specs/kombuisco-roadmap.md` K07. K05 was verified by the owner on 2026-12-07. K06 (git sync) is deferred.
> **Not yet done by hand:** the Chrome extension has not been loaded in Edge, and the VS Code extension has not been run
> in VS Code's Extension Development Host. Both are tested in Node and Playwright's Chromium only.

## What was built

### The Factory API (the routes the clients needed)

- **`GET /v1/work-items?external=<key>`** (K07.2). A work item names its links to other systems in its `external`
  list; the lookup also matches its `pull_request.key`, ignoring case. Linking is an ordinary PATCH of `external`.
- **`GET /v1/work-items?assignee=me` and `?review=me`** (K07.6): the caller's tasks, and the work items whose open
  pull request names the caller as a reviewer.
- **`GET /v1/commons/posts?notify=me[&since=][&kind=]`** (K07.4): the posts addressed to a person (their `notify` or
  `mentions` list) across the channels they may see, newest first, without their own. Only your own, unless Admin.
- **The seed** links ST-311 to Jira `DEL-311`, gives TK-118 an open pull request (`bitbucket:acme/checkout-web#42`,
  reviewers priya-s and stevie), and adds AR-002, the technical design for the slot picker and the hold.

### The shared library (`apps/kombuisco-client/`)

`records.js`, `vfs.js` (now with `artifacts/`) and `tree.js` (now with reviews, my tasks and runs) from the first slices,
and three new modules: `actions.js` (lookup, link, pick up, hand to a coding teammate, take back, technical design,
post, vote, pause or resume a teammate, sign-in and refresh), `notify.js` (what to notify, as a pure function) and
`views.js` (API records to the data of `<kr-approval-gate>`, `<kr-record-card>`, `<kr-commons-post>`, `<kr-run-card>`,
`<kr-kanban>` and the teammate chip).

### The Chrome extension (`apps/chrome-extension/`)

- **Side panel** (K07.1, K07.5): the 44 px header (mark, KombuisCo, search, Needs you, full tab, avatar); For you, where a
  gate opens as the compact `<kr-approval-gate>` with Approve and Send back; the record linked to the page, with its gate,
  its last three posts and its runs; search, whose result opens in the same place.
- **Context** (K07.2): one page reader for Jira issues, Bitbucket pull requests and Target Process cards. It sends only
  the key. With no record linked the panel says so and offers to link a work item.
- **Full-tab pages** (K07.3): roadmap (epics on a board by studio), approvals (waiting for you, waiting for others,
  approved lately, with the full gate and its votes), Commons (channels, posts, posting) and teammates (pause, resume).
- **Notifications** (K07.4): every minute through `chrome.alarms`, and at once when the open panel hears the event stream.
  The toolbar badge counts what needs you; a switch in Settings turns notifications off.

### The VS Code extension (`apps/vscode-extension/`)

- **The KombuisCo view** in its own activity-bar container with the one-colour mark (K07.7): Waiting for me, My tasks,
  My work, Pull requests to review, Work items, Products, Teammates, Runs and Commons.
- **Commands** on the tree's context menu (K07.6): pick up a task, hand it to a coding teammate, take it back, open the
  technical design (opens `kombuisco:/artifacts/<id>.md`), post to the Commons (`@id` names notify).
- **Webviews** for approvals and run detail, drawn with the K01 components. They hold no token: the extension reads the
  API and posts the data; a vote comes back as a message.
- **The status bar item** (K07.7): `$(kombuisco-mark)` and the count of gates waiting, refreshed every minute and after a
  vote or command. A click opens the approvals.
- **Sign-in** (K03, R6.2): "KombuisCo: Sign in" with the factory's local accounts. The factory token and its refresh token
  are kept in SecretStorage, and an expired token is refreshed once. "Set factory token" stays.

## Decisions for the owner's review

1. **External keys are strings in one list**, one prefix per system: Jira keys as they are, `bitbucket:<ws>/<repo>#<n>`,
   `tp:<id>`. The design spoke of `?external=WOS-311` only; Bitbucket and Target Process needed a form.
2. **Notifications come from a new route**, `GET /v1/commons/posts?notify=me`, not from the event stream alone: a
   stopped service worker cannot hold the stream open, and the events do not say who a post is addressed to.
3. **"Blockers" means blocker posts addressed to the person**, plus new gates in their inbox (a gate's own blockers show
   in the notification's text). A gate that leaves the inbox and comes back is notified again.
4. **The first check after install is quiet**: it records what is there, so a person is not told about a backlog.
5. **Pull requests waiting for review are a work item's `pull_request`** (key, url, state, reviewers), filled by the git
   service when K06 comes back. There is no pull request resource.
6. **Hand to a coding teammate** offers active Build-studio teammates only. It sets the assignee and records a handover;
   the teammate still only proposes (D10). Take back records the handover the other way.
7. **The extensions carry copies** of `public/kombuisco/` and `apps/kombuisco-client/` (`npm run clients:sync`, checked by
   `test/kombuisco/clients-api.test.js`), since an extension cannot load files from outside its folder. VS Code imports
   its copy (`media/kombuisco-client/`, with a `package.json` saying ES modules), so the extension folder stands alone.
8. **The status bar mark is a font** (`media/kombuisco-icons.ttf`, U+E001), built by `scripts/make-vscode-icon-font.js` from
   the mark's shapes, because VS Code's status bar draws only font glyphs. Checked in Chromium (it loads and draws the
   eleven stakes, the gap and the centre); a test checks the file is current.
9. **Undo is off** on the gate in the clients: a vote is kept by the factory, and there is no route to take one back.
   Delegation from the gate's "Delegate" link says to use KombuisCo's approvals settings; the delegation route exists
   (`POST /v1/delegations`) but no client screen for it is built.

## Not built, or not checked

1. **Loaded in Edge** and **run in VS Code's Extension Development Host**: neither yet.
2. **Sign-in with Google or Entra from VS Code** (PKCE through the browser). VS Code signs in with local accounts only.
3. **The approvals inbox's studio filters, saved views and Board** (K05.7).
4. **People's names**: there is no people route in `/v1`, so the clients show a person's id where a teammate shows its name.
5. **Target Process's real page markup** was not available: its reader takes the card id from the address and the title
   from common class names.

## Tests

- `test/kombuisco/clients-api.test.js` (10): the lookup by key and by pull request, linking, `assignee` and `review`,
  `/commons/posts` (mentions, replies, own and hidden channels left out, since, kind, only your own), notifications,
  views, coding teammates, a teammate refused a vote, every `/v1` route in either client in the contract, no secret in
  either client and no token in Chrome, and the copies current.
- `test/kombuisco/vscode-commands.test.js` (13): the status bar count, the font, my tasks and pull requests to review, the
  five commands, the approvals webview voting through the API, the run webview, sign-in, the token refresh, and test
  script 2 (a stale save from the editor offers Compare, keeps both versions, and Reapply mine saves).
- `test/kombuisco/vscode-tree.test.js` (7): the view's sections, now with the shared `vscode` stub (`vscode-stub.js`).
- `npm run test:chrome` (27 checks in Playwright's Chromium, against a real factory core): the header, For you, no
  record linked and linking one, test script 1 (the record, its gate and its thread), a Jira issue and a Bitbucket pull
  request opening their records, the key the reader gives, notifications (told once, never the words), the badge, test
  script 3 (approve from the side panel, then approved in the full tab), the roadmap, Commons and teammates pages,
  signed out, and KombuisCo not there.
- `node --test --test-force-exit test/kombuisco/*.test.js`: the factory core and the clients.
