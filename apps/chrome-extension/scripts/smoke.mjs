// npm run test:chrome: loads the unpacked extension into Playwright's Chromium, against a REAL factory core (the Factory
// API on a temp folder with the seed story), and runs the K07 test script:
//
//   1. On a Jira issue linked to a story, the side panel shows the record, its gate and its thread; with no record
//      linked it says so, and linking one works (R2).
//   3. Approving a gate from the side panel: the same gate shows approved in the full tab (R1.3, K05).
//   and: notifications for a post naming the person, without its words (R3); the roadmap, Commons and teammates pages.
//
// Who is signed in: the stand-in session (`state.signedIn`) is Stevie, an Approver; Node's own calls name a person with
// x-test-person. Jira and Bitbucket are fake pages served by Playwright: nothing reaches a real Atlassian site.
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createKombuisCo } from '../../../src/kombuisco/index.js';

const EXTENSION = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checks = [];
const check = (name, ok, detail = '') => { checks.push({ name, ok }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };

// ---------- a real factory core, with a stand-in session ----------
const PEOPLE = { stevie: ['read', 'write', 'approve', 'hire', 'admin'], 'priya-s': ['read', 'write'], 'lerato-m': ['read', 'write', 'approve'] };
const state = { signedIn: true };
const person = (id) => ({ id, kind: 'person', name: id === 'stevie' ? 'Stevie' : id, roles: [], permissions: PEOPLE[id], via: 'session', can: (p) => PEOPLE[id].includes(p) });
const auth = async (req) => {
  const named = req.headers['x-test-person'];
  if (typeof named === 'string' && PEOPLE[named]) return person(named);
  return state.signedIn ? person('stevie') : null;
};
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'kombuisco-chrome-data-'));
const kombuisco = await createKombuisCo({ root, clock: { iso: () => new Date().toISOString() }, auth, sampleData: true, watch: false, log: { info() {}, warn() {}, error() {} } });
const server = http.createServer((req, res) => {
  if (req.url === '/healthz') { res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify({ status: 'ok', version: 'smoke' })); }
  return kombuisco.handle(req, res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const kombuiscoUrl = `http://localhost:${server.address().port}`;
const api = async (pathname, { method = 'GET', as = 'stevie', json } = {}) => {
  const res = await fetch(`http://127.0.0.1:${server.address().port}${pathname}`, { method, headers: { 'x-test-person': as, ...(json ? { 'content-type': 'application/json' } : {}) }, body: json ? JSON.stringify(json) : undefined });
  return res.json();
};

const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'kombuisco-chrome-'));
const context = await chromium.launchPersistentContext(profile, {
  channel: 'chromium', // the new headless mode, which loads extensions
  args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`],
});
const text = async (locator, pattern, timeout = 10000) => (await locator.filter({ hasText: pattern }).first().textContent({ timeout })).trim();

try {
  let [worker] = context.serviceWorkers();
  worker ??= await context.waitForEvent('serviceworker', { timeout: 15000 });
  const id = new URL(worker.url()).host;
  check('the service worker starts', Boolean(id), `chrome-extension://${id}`);

  // The fake Jira site: DEL-311 is linked to ST-311 in the seed; DTE-42 is linked to nothing.
  await context.route('https://smoke.atlassian.net/**', (route) => {
    const key = new URL(route.request().url()).pathname.split('/').pop();
    return route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><title>${key}</title>
        <h1 data-testid="issue.views.issue-base.foundation.summary.heading">Issue ${key}</h1>
        <button data-testid="issue.views.issue-base.foundation.change-issue-type.button">Story</button>
        <div data-testid="issue.views.issue-base.foundation.status.status-field-wrapper">In Progress</div>`,
    });
  });
  await context.route('https://bitbucket.org/**', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>PR</title><h1>TK-118 Slot picker component</h1>' }));

  const panel = await context.newPage();
  await panel.goto(`chrome-extension://${id}/sidepanel/sidepanel.html`);
  await panel.evaluate((url) => chrome.storage.sync.set({ kombuiscoUrl: url }), kombuiscoUrl);

  // The panel reads "the active tab"; the smoke opens each site page, then brings the panel back with that tab active
  // in the window the panel asks about. Here the panel asks the content script on every tab it finds instead.
  await panel.addInitScript(() => {
    const original = chrome.tabs.query.bind(chrome.tabs);
    chrome.tabs.query = async (q) => {
      if (!q?.active) return original(q);
      // Without the tabs permission a tab's URL is hidden: take the newest tab whose page reader answers.
      const tabs = (await original({})).sort((a, b) => b.id - a.id);
      for (const t of tabs) {
        try { if (await chrome.tabs.sendMessage(t.id, { type: 'kombuisco:context' })) return [t]; } catch { /* no reader there */ }
      }
      return [];
    };
  });

  const jira = await context.newPage();
  await jira.goto('https://smoke.atlassian.net/browse/DTE-42');
  await panel.reload();

  check('the side panel finds KombuisCo', (await text(panel.locator('#status'), /Connected|reachable|answer/)) === 'Connected to KombuisCo');
  const who = await text(panel.locator('#who'), /Signed in|Sign in/);
  check('the side panel knows who you are from your KombuisCo session', who.startsWith('Signed in as Stevie'), who);
  const needs = await text(panel.locator('#needs'), /\d+ needs? you/);
  check('the header counts the gates that need you', /^[1-9]\d* needs? you$/.test(needs), needs);
  check('the header has the mark, search, full-tab button and avatar', await panel.locator('.bar kr-mark').count() === 1 && await panel.locator('#q').isVisible() && await panel.locator('#full-tab').isVisible() && await panel.locator('#avatar').isVisible());
  const header = await panel.locator('.bar').boundingBox();
  check('the header is 44 px high', Math.round(header.height) === 44, `${header.height}`);
  const titles = await panel.locator('#for-you .gate__title').allTextContents();
  check('For you lists PP-031, the gate waiting for Stevie', titles.some((t) => t.includes('PRD-031')), titles.join(' | '));

  // R2.2: no record linked to DTE-42; link EP-031 from the panel.
  const none = await text(panel.locator('#page'), /No factory record|linked/);
  check('with no record linked, the panel says so and offers to link one', none.includes('No factory record is linked to DTE-42') && await panel.locator('#link-id').isVisible(), none.slice(0, 80));
  await panel.fill('#link-id', 'EP-031');
  await panel.click('.link button[type="submit"]');
  await panel.locator('#page kr-record-card[record-id="EP-031"]').waitFor({ timeout: 10000 });
  const epic = await api('/v1/work-items/EP-031');
  check('linking saves the key on the record, and the panel shows it', (epic.external ?? []).includes('DTE-42'), JSON.stringify(epic.external));

  // R2.1 (test script 1): the record, its gate and its thread.
  const gateOnPage = await panel.locator('#page kr-approval-gate[gate-id="PP-031"]').count();
  const posts = await panel.locator('#page kr-commons-post').count();
  check('the panel shows the record\'s gate and its Commons thread', gateOnPage === 1 && posts >= 1, `gate ${gateOnPage}, posts ${posts}`);
  check('the panel shows teammate activity (or says there is none)', /Teammate activity/.test(await panel.locator('#page').textContent()));

  // A seeded link: DEL-311 is ST-311.
  await jira.goto('https://smoke.atlassian.net/browse/DEL-311');
  await panel.reload();
  await panel.locator('#page kr-record-card[record-id="ST-311"]').waitFor({ timeout: 10000 });
  check('a Jira issue linked in the factory opens its story', true, 'DEL-311 → ST-311');

  // A Bitbucket pull request: TK-118's.
  await jira.goto('https://bitbucket.org/acme/checkout-web/pull-requests/42');
  await panel.reload();
  await panel.locator('#page kr-record-card[record-id="TK-118"]').waitFor({ timeout: 10000 });
  check('a Bitbucket pull request opens the task it belongs to', true, 'acme/checkout-web#42 → TK-118');

  const read = await panel.evaluate(async () => {
    for (const tab of await chrome.tabs.query({})) {
      try { const ctx = await chrome.tabs.sendMessage(tab.id, { type: 'kombuisco:context' }); if (ctx?.key) return ctx; } catch { /* no reader on that tab */ }
    }
    return null;
  });
  check('the page reader gives only the key the factory stores', read?.external === 'bitbucket:acme/checkout-web#42', read?.external ?? 'no answer');

  // Notifications (R3): the first check sets the baseline; a post naming Stevie is then told once, without its words.
  const first = await panel.evaluate(() => chrome.runtime.sendMessage({ type: 'kombuisco:check' }));
  check('the service worker counts what needs the person', first?.needsYou >= 1, JSON.stringify(first));
  await api('/v1/commons/channels/epic-EP-031/posts', { method: 'POST', as: 'priya-s', json: { kind: 'blocker', body: 'The slot service is down in staging: secret words', mentions: ['stevie'] } });
  const second = await panel.evaluate(() => chrome.runtime.sendMessage({ type: 'kombuisco:check' }));
  const blocker = (second?.told ?? []).find((n) => n.kind === 'blocker');
  check('a blocker naming the person is notified once, naming the record and the person', blocker?.title === 'Blocker on EP-031' && /priya-s/.test(blocker.message), JSON.stringify(blocker));
  check('a notification never carries what the post says', !JSON.stringify(second?.told ?? []).includes('secret words'));
  const third = await panel.evaluate(() => chrome.runtime.sendMessage({ type: 'kombuisco:check' }));
  check('the same post is not told twice', (third?.told ?? []).length === 0, JSON.stringify(third?.told));
  const badge = await panel.evaluate(() => chrome.action.getBadgeText({}));
  check('the toolbar badge counts what needs the person', /^\d+$/.test(badge), badge);

  // Test script 3: approve PP-031 from the side panel, then see it approved in the full tab.
  await panel.locator('#for-you li[data-gate="PP-031"] .gate__open').click();
  const compact = panel.locator('#gate-detail kr-approval-gate[variant="compact"]');
  await compact.waitFor({ timeout: 10000 });
  await compact.locator('button[data-action="approve"]').click();
  const noteEl = panel.locator('#gate-detail p.note');
  await noteEl.filter({ hasText: /Approved|vote is in|Not saved/ }).waitFor({ timeout: 10000 });
  const outcome = (await noteEl.textContent()).trim();
  check('approving from the side panel is saved by the factory', outcome === 'Approved.', outcome);

  const tab = await context.newPage();
  await tab.goto(`chrome-extension://${id}/pages/app.html#approvals/PP-031`);
  const full = tab.locator('kr-approval-gate[variant="full"][gate-id="PP-031"]');
  await full.waitFor({ timeout: 10000 });
  check('the same gate shows approved in the full tab', (await full.getAttribute('state')) === 'approved');

  await tab.goto(`chrome-extension://${id}/pages/app.html#roadmap`);
  await tab.locator('kr-kanban').waitFor({ timeout: 10000 });
  check('the roadmap page draws the epics on the board', /EP-031|Same-day/.test(await tab.locator('kr-kanban').evaluate((n) => n.shadowRoot.textContent)));

  await tab.goto(`chrome-extension://${id}/pages/app.html#commons/epic-EP-031`);
  await tab.locator('#post-body').waitFor({ timeout: 10000 });
  const before = await tab.locator('kr-commons-post').count();
  await tab.fill('#post-body', 'Picked up the hold rules from the decision above.');
  await tab.click('.post-form button[type="submit"]');
  await tab.waitForFunction((n) => document.querySelectorAll('kr-commons-post').length > n, before, { timeout: 10000 });
  check('the Commons page lists a channel\'s posts and posts to it', true, `${before} → ${await tab.locator('kr-commons-post').count()}`);

  await tab.goto(`chrome-extension://${id}/pages/app.html#teammates`);
  await tab.locator('kr-teammate-chip[teammate-id="bo"]').waitFor({ timeout: 10000 });
  check('the teammates page lists the registry, with pause for an active teammate', await tab.locator('button', { hasText: 'Pause' }).count() > 0);

  check('the chat is off until Phase 14', await panel.locator('#ask').isDisabled());

  state.signedIn = false;
  await panel.reload();
  const out = await text(panel.locator('#who'), /Sign in/);
  check('signed out, the panel offers KombuisCo\'s sign-in', out.startsWith('Sign in to KombuisCo'), out);

  server.closeAllConnections?.();
  server.close();
  await panel.reload();
  const down = await text(panel.locator('#status'), /Connected|reachable|answer/);
  check('the side panel says when KombuisCo is not there', down !== 'Connected to KombuisCo', down);
} catch (err) {
  check('the smoke ran to the end', false, err.message.split('\n')[0]);
  if (process.env.SMOKE_DEBUG) for (const p of context.pages()) console.log(p.url(), '\n', (await p.locator('body').textContent().catch(() => '')).replace(/\s+/g, ' ').slice(0, 600));
} finally {
  await context.close();
  server.closeAllConnections?.();
  server.close();
  await kombuisco.close();
  await fs.rm(profile, { recursive: true, force: true });
  await fs.rm(root, { recursive: true, force: true });
}
const failed = checks.filter((c) => !c.ok).length;
console.log(failed ? `${failed} of ${checks.length} checks failed` : `all ${checks.length} checks passed`);
process.exitCode = failed ? 1 : 0;
