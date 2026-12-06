# Kraal for Chrome and Edge

A browser extension that puts Kraal beside the page you're on (K07.1). It is one Manifest V3 build for Chrome and Edge,
with no build step and no dependencies, like the rest of Kraal.

**What the side panel shows**

- **Connected or not:** whether Kraal answers (`GET /healthz`, which needs no sign-in).
- **Who you are:** your Kraal session in this browser (`GET /v1/auth/me`). With no session, the panel links to Kraal's
  sign-in in a tab.
- **For you:** the gates waiting for you, oldest first, each with its wait and any blocker
  (`GET /v1/approvals?mine=true`). The header counts them as "Needs you".
- **This page:** on a Jira issue, its key, summary, type and status, read from the page. A factory record linked to the
  issue is not shown yet (K07.2), because the Factory API has no lookup by an external key.

The chat box is there but switched off until Phase 14. Nothing on the Jira page is changed, and nothing from the page
is sent to Kraal.

The extension calls only the Factory API (`/v1`, the contract in `src/kraal/api/openapi.yaml`) and `/healthz`. It holds
no secret and no Jira or Bitbucket credentials.

## Try it

1. Start Kraal (`npm start`, which listens on `https://localhost:11001` by default).
2. Open `chrome://extensions` (or `edge://extensions`), turn on **Developer mode**, choose **Load unpacked**, and pick
   this folder (`apps/chrome-extension`).
3. Click the Kraal button in the toolbar. The side panel should say **Connected to Kraal**.
4. Open a Jira issue (`https://<site>.atlassian.net/browse/DTE-123`). The panel shows its key, summary, type and status.

To point it at another Kraal, use **Settings** in the panel. An address other than localhost asks for your permission
for that one site.

## Tests

`npm run test:chrome` loads the extension into Playwright's Chromium, runs it against a stand-in Kraal that answers the
four routes above, and checks the panel and the Jira reader (10 checks). It is not yet loaded in Edge, and it has not
been run against a live Kraal.
