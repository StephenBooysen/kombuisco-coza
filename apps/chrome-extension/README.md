# KombuisCo for Chrome and Edge

A browser extension that puts KombuisCo beside the page you're on (K07). It is one Manifest V3 build for Chrome and Edge,
with no build step and no dependencies, like the rest of KombuisCo.

**The side panel**

- **The header (44 px):** the mark, search, the "Needs you" count, open in a full tab, and your avatar.
- **Connected or not:** whether KombuisCo answers (`GET /healthz`, which needs no sign-in), and who you are
  (`GET /v1/auth/me` with your KombuisCo session). With no session, it links to KombuisCo's sign-in in a tab.
- **For you:** the gates waiting for you, oldest first. Choose one to open its compact gate and approve it or send it
  back with a reason. The factory decides: a vote needs the Approver role, and the gate's checks must pass.
- **This page:** on a Jira issue, a Bitbucket pull request or a Target Process card, the factory record linked to it,
  with its gate, its Commons thread and its teammates' runs. With none linked, it offers to link one.
  Only the item's key (`DEL-311`, `bitbucket:acme/checkout-web#42`, `tp:1234`) goes to KombuisCo.

**The full-tab pages** (`pages/app.html`): roadmap, approvals, Commons (with posting) and teammates (pause and resume).

**Notifications:** approvals waiting, blockers and replies addressed to you, checked every minute and whenever the open
panel hears a change. A notification names the record and the person, never what a post says. The toolbar badge counts
what needs you. Turn notifications off in **Settings**.

The extension calls only the Factory API (`/v1`, the contract in `src/kombuisco/api/openapi.yaml`) and `/healthz`, with your
KombuisCo session cookie. It holds no secret and no Jira or Bitbucket credentials, and it never changes the page.

`kombuisco/` and `kombuisco-client/` are copies of `public/kombuisco/` and `apps/kombuisco-client/`, made by `npm run clients:sync`.
Never edit them: change the source and run it again.

## Try it

1. Start KombuisCo (`npm start`, which listens on `https://localhost:11001` by default).
2. Open `chrome://extensions` (or `edge://extensions`), turn on **Developer mode**, choose **Load unpacked**, and pick
   this folder (`apps/chrome-extension`).
3. Click the KombuisCo button in the toolbar. The side panel should say **Connected to KombuisCo**.
4. Open a Jira issue linked to a story (the seed links `DEL-311` to ST-311), or link one from the panel.

To point it at another KombuisCo, use **Settings** in the panel. An address other than localhost asks for your permission
for that one site.

## Tests

`npm run test:chrome` loads the extension into Playwright's Chromium against a real factory core (a temp folder with the
seed story), with fake Jira and Bitbucket pages, and runs the K07 test script (27 checks). It has not been loaded in Edge.
