// npm run test:chrome: loads the unpacked extension into Playwright's Chromium, then checks the service worker starts,
// the side panel says whether Kraal answers, who is signed in, what waits for them, and the Jira reader reads an issue
// page. Kraal is a stand-in that answers the four routes the panel calls. Jira is a fake page: nothing reaches real Jira.
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const EXTENSION = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];
const check = (name, ok, detail = '') => { checks.push({ name, ok }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };

// A stand-in Kraal on a free port. `signedIn` switches the session on and off to test both panels.
const state = { signedIn: true };
const kraal = http.createServer((req, res) => {
  const send = (status, body) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.setHeader('Access-Control-Allow-Origin', '*'); res.end(JSON.stringify(body)); };
  if (req.url === '/healthz') return send(200, { status: 'ok', version: 'smoke' });
  if (req.url === '/v1/auth/me') {
    return state.signedIn
      ? send(200, { id: 'stevie', kind: 'person', name: 'Stevie', roles: ['Approver', 'Security Lead'], permissions: ['read', 'approve'], via: 'session' })
      : send(401, { type: 'sign-in-required', status: 401 });
  }
  if (req.url?.startsWith('/v1/approvals?mine=true')) {
    if (!state.signedIn) return send(401, { type: 'sign-in-required', status: 401 });
    return send(200, {
      items: [
        { id: 'APR-1', gate: 'design-package', record: 'EP-031', title: 'Same-day delivery slots: design package', status: 'waiting-for-approval', state: 'review', blocked_by: [], wait_hours: 30, over_target: true, target_hours: 24 },
        { id: 'APR-2', gate: 'go-live', record: 'EP-031', title: 'Same-day delivery slots: go-live', status: 'waiting-for-approval', state: 'blocked', blocked_by: ['ADR-020 is not accepted'], wait_hours: 2, over_target: false, target_hours: 24 },
      ],
      total: 2,
      next_cursor: null,
    });
  }
  send(404, { type: 'not-found', status: 404 });
});
await new Promise((resolve) => kraal.listen(0, '127.0.0.1', resolve));
const kraalUrl = `http://localhost:${kraal.address().port}`;

const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'kraal-chrome-'));
const context = await chromium.launchPersistentContext(profile, {
  channel: 'chromium', // the new headless mode, which loads extensions
  args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`],
});
try {
  let [worker] = context.serviceWorkers();
  worker ??= await context.waitForEvent('serviceworker', { timeout: 15000 });
  const id = new URL(worker.url()).host;
  check('the service worker starts', Boolean(id), `chrome-extension://${id}`);

  // The fake Jira issue page (served for https://smoke.atlassian.net, which the content script matches).
  await context.route('https://smoke.atlassian.net/**', (route) => route.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><title>DTE-42</title>
      <h1 data-testid="issue.views.issue-base.foundation.summary.heading">Show delivery slots by store</h1>
      <button data-testid="issue.views.issue-base.foundation.change-issue-type.button">Story</button>
      <div data-testid="issue.views.issue-base.foundation.status.status-field-wrapper">In Progress</div>`,
  }));
  const jira = await context.newPage();
  await jira.goto('https://smoke.atlassian.net/browse/DTE-42');

  const panel = await context.newPage();
  await panel.goto(`chrome-extension://${id}/sidepanel/sidepanel.html`);
  await panel.evaluate((url) => chrome.storage.sync.set({ kraalUrl: url }), kraalUrl);
  await panel.reload();

  const status = (await panel.locator('#status').filter({ hasText: /Connected|reachable|answer/ }).textContent({ timeout: 10000 })).trim();
  check('the side panel finds Kraal', status === 'Connected to Kraal', status);

  const who = (await panel.locator('#who').filter({ hasText: /Signed in|Sign in/ }).textContent({ timeout: 10000 })).trim();
  check('the side panel knows who you are from your Kraal session', who.startsWith('Signed in as Stevie'), who);

  const waiting = (await panel.locator('#needs').filter({ hasText: /\d+ needs? you/ }).textContent({ timeout: 10000 })).trim();
  check('the header counts the gates that need you', waiting === '2 need you', waiting);
  const titles = await panel.locator('#for-you .gate__title').allTextContents();
  check('the panel lists the gates waiting for you, in order', titles.length === 2 && titles[0].includes('design package'), titles.join(' | '));
  const blocked = (await panel.locator('#for-you .gate__state-blocked').textContent()).trim();
  check('a blocked gate says what blocks it', blocked === 'Blocked: ADR-020 is not accepted', blocked);

  const read = await panel.evaluate(async () => {
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      try { const ctx = await chrome.tabs.sendMessage(tab.id, { type: 'kraal:context' }); if (ctx) return ctx; } catch { /* no reader on that tab */ }
    }
    return null;
  });
  check('the Jira reader reads the issue', read?.key === 'DTE-42' && read?.summary === 'Show delivery slots by store' && read?.status === 'In Progress',
    read ? `${read.key} · ${read.summary} · ${read.type} · ${read.status}` : 'no answer');

  const composer = await panel.locator('#ask').isDisabled();
  check('the chat is off until Phase 14', composer);

  state.signedIn = false;
  await panel.reload();
  const out = (await panel.locator('#who').filter({ hasText: /Sign in/ }).textContent({ timeout: 10000 })).trim();
  check('signed out, the panel offers Kraal\'s sign-in', out.startsWith('Sign in to Kraal'), out);

  kraal.close();
  await panel.reload();
  const down = (await panel.locator('#status').filter({ hasText: /Connected|reachable|answer/ }).textContent({ timeout: 10000 })).trim();
  check('the side panel says when Kraal is not there', down !== 'Connected to Kraal', down);
} finally {
  await context.close();
  kraal.close();
  await fs.rm(profile, { recursive: true, force: true });
}
const failed = checks.filter((c) => !c.ok).length;
console.log(failed ? `${failed} of ${checks.length} checks failed` : `all ${checks.length} checks passed`);
process.exitCode = failed ? 1 : 0;
