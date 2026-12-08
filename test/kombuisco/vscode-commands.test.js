// K07.6, K07.7 and K03 in VS Code: the commands (pick up, hand to a coding teammate, take back, open the technical design,
// post to the Commons), the approvals and run webviews, the status bar item and sign-in, driven through a stub `vscode`
// (test/kombuisco/vscode-stub.js) over a live KombuisCo. The test 2 of the K07 test script (a stale save opens the merge choice)
// is in client-vfs.test.js and client-records.test.js.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { startKombuisCo } from './helpers.js';
import { createStub, loadExtension, contextFor } from './vscode-stub.js';
import { buildFont, OUT as FONT, CODEPOINT } from '../../scripts/make-vscode-icon-font.js';

let k;
const realFetch = globalThis.fetch;
const { vscode, captured } = createStub();
const extension = loadExtension(vscode);
const calls = [];

before(async () => {
  k = await startKombuisCo();
  captured.config = { 'kombuisco.url': k.base };
  // A token stands in for a person: `Bearer test-person` is Stevie (an Approver), `Bearer expired` is refused, and the
  // refresh route trades `r1` for a working token, once.
  globalThis.fetch = async (url, init = {}) => {
    const u = new URL(String(url));
    calls.push(`${init.method ?? 'GET'} ${u.pathname}`);
    if (u.pathname === '/v1/auth/session') {
      const body = JSON.parse(init.body);
      if (body.email === 'stevie@acme.example' && body.password === 'right') return Response.json({ access_token: 'test-person', refresh_token: 'r1', person: { id: 'stevie', name: 'Stevie' } });
      return Response.json({ type: '/v1/problems/sign-in-refused', status: 401, detail: 'The email address or password is wrong.' }, { status: 401 });
    }
    if (u.pathname === '/v1/auth/refresh') {
      const body = JSON.parse(init.body);
      return body.refresh_token === 'r1' ? Response.json({ access_token: 'test-person', refresh_token: 'r2' }) : Response.json({ status: 401 }, { status: 401 });
    }
    const headers = { ...(init.headers ?? {}) };
    if (headers.authorization === 'Bearer expired') return Response.json({ type: '/v1/problems/sign-in-required', status: 401 }, { status: 401 });
    if (headers.authorization === 'Bearer test-person') {
      delete headers.authorization;
      headers['x-test-person'] = 'stevie';
    }
    return realFetch(url, { ...init, headers });
  };
  captured.secrets.set('kombuisco.token', 'test-person');
  await extension.activate(contextFor(captured));
});
after(async () => {
  globalThis.fetch = realFetch;
  await k?.stop();
});

const until = async (fn, ms = 3000) => {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v || Date.now() > end) return v;
    await new Promise((r) => setTimeout(r, 25));
  }
};
const task = async (id) => (await k.request(`/v1/work-items/${id}`)).body;
const lastMessage = () => captured.messages.at(-1);

test('K07.7: the status bar shows the one-colour mark and how many gates wait for the person', async () => {
  const ok = await until(() => captured.status?.visible && captured.status.text.startsWith('$(kombuisco-mark)'));
  assert.ok(ok, `status bar: ${captured.status?.text}`);
  assert.equal(captured.status.text, '$(kombuisco-mark) 1', 'PP-031 waits for Stevie');
  assert.equal(captured.status.command, 'kombuisco.openApprovals');
});

test('K07.7: the mark is a font glyph (VS Code\'s status bar draws only fonts), built from the mark and current', async () => {
  const pkg = JSON.parse(await fs.readFile(new URL('../../apps/vscode-extension/package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.contributes.icons['kombuisco-mark'].default.fontCharacter, `\\${CODEPOINT.toString(16).toUpperCase()}`);
  assert.deepEqual(await fs.readFile(FONT), buildFont(), 'run node scripts/make-vscode-icon-font.js');
  assert.equal(pkg.contributes.viewsContainers.activitybar[0].icon, 'media/kombuisco/brand/kombuisco-mark-mono.svg', 'the activity bar uses the one-colour mark');
  await fs.access(new URL('../../apps/vscode-extension/media/kombuisco/brand/kombuisco-mark-mono.svg', import.meta.url));
});

test('R4.1: the view lists my tasks and the pull requests waiting for my review', async () => {
  const roots = await captured.tree.getChildren();
  const prs = await captured.tree.getChildren(roots.find((r) => r.label === 'Pull requests to review'));
  const tk118 = prs.find((p) => p.recordId === 'TK-118');
  assert.ok(tk118, 'TK-118\'s pull request waits for Stevie');
  assert.equal(tk118.command.arguments[0].toString(), 'https://bitbucket.org/acme/checkout-web/pull-requests/42');
  const mine = await captured.tree.getChildren(roots.find((r) => r.label === 'My tasks'));
  assert.equal(mine[0].label, 'No task is assigned to you.');
});

test('R4.2: pick up a task: it is assigned to the person and in progress', async () => {
  await captured.commands['kombuisco.pickUp']({ recordId: 'TK-119', contextValue: 'kombuisco.task' });
  const t = await task('TK-119');
  assert.equal(t.assignee, 'stevie');
  assert.equal(t.status, 'in-progress');
  assert.match(lastMessage().text, /TK-119 is yours/);
  const roots = await captured.tree.getChildren();
  const mine = await captured.tree.getChildren(roots.find((r) => r.label === 'My tasks'));
  assert.ok(mine.some((n) => n.recordId === 'TK-119' && n.contextValue === 'kombuisco.task'), 'the task is in My tasks, with the task commands');
});

test('R4.2: hand a task to a coding teammate: only active coding teammates are offered; a handover records it', async () => {
  let offered = [];
  captured.picks.push((item) => { offered.push(item.id); return item.id === 'bo'; });
  await captured.commands['kombuisco.handToTeammate']({ recordId: 'TK-119' });
  offered = [...new Set(offered)];
  assert.ok(offered.includes('bo'));
  assert.ok(!offered.includes('ada'), 'a product teammate is not offered');
  const t = await task('TK-119');
  assert.equal(t.assignee, 'bo');
  assert.equal(t.handed_by, 'stevie');
  const handovers = (await k.request('/v1/handovers?limit=50')).body.items;
  assert.ok(handovers.some((h) => h.record === 'TK-119' && h.from === 'stevie' && h.to === 'bo'));
  assert.match(lastMessage().text, /handed to Bo/);
});

test('R4.2: take a task back: the person is assigned again, and the handover back is recorded', async () => {
  await captured.commands['kombuisco.takeBack']({ recordId: 'TK-119' });
  const t = await task('TK-119');
  assert.equal(t.assignee, 'stevie');
  assert.equal(t.handed_by, undefined);
  const handovers = (await k.request('/v1/handovers?limit=50')).body.items;
  assert.ok(handovers.some((h) => h.record === 'TK-119' && h.from === 'bo' && h.to === 'stevie'));
});

test('R4.2: open the technical design: the epic\'s design naming the task\'s story opens from artifacts/', async () => {
  const before = captured.shown.length;
  await captured.commands['kombuisco.openDesign']({ recordId: 'TK-119' });
  assert.equal(captured.shown.length, before + 1);
  assert.equal(captured.shown.at(-1).toString(), 'kombuisco:/artifacts/AR-002.md');
  const design = new TextDecoder().decode(await captured.fs.readFile(captured.shown.at(-1)));
  assert.match(design, /Technical design: slot picker and hold/, 'the design opens through the kombuisco: file system');
  await captured.commands['kombuisco.openDesign']({ recordId: 'DEF-061' });
  assert.match(lastMessage().text, /DEF-061 has no technical design yet/);
});

test('R4.2: post to the Commons from a task: the task\'s channel is made, and named people are notified', async () => {
  captured.picks.push({ label: 'question' });
  captured.inputs.push('Is the 10 minute hold per slot or per basket? @priya-s');
  await captured.commands['kombuisco.postToCommons']({ recordId: 'TK-119', contextValue: 'kombuisco.task' });
  const posts = (await k.request('/v1/commons/channels/task-TK-119/posts')).body.items;
  assert.equal(posts.length, 1);
  assert.equal(posts[0].kind, 'question');
  assert.deepEqual(posts[0].mentions, ['priya-s']);
  const forPriya = (await k.request('/v1/commons/posts?notify=me', { as: 'priya-s' })).body.items;
  assert.ok(forPriya.some((p) => p.id === posts[0].id), 'Priya sees it in her notifications');
});

test('R4.3: the approvals webview draws the gate from the components, and a vote goes through the API', async () => {
  await captured.commands['kombuisco.openApprovals']('PP-031');
  const panel = captured.panels.find((p) => p.viewType === 'kombuisco.approvals');
  assert.ok(panel, 'a webview panel opens');
  assert.match(panel.webview.html, /Content-Security-Policy/);
  assert.match(panel.webview.html, /kombuisco\/components\/index\.js/);
  assert.match(panel.webview.html, /webview\.js/);
  const first = panel.posted.findLast((m) => m.type === 'approvals');
  assert.equal(first.selected, 'PP-031');
  assert.equal(first.state, 'review');
  assert.equal(first.gate.gate, 'Product package');
  assert.ok(first.gate.approvers.some((a) => a.you && a.vote === null), 'Stevie\'s vote is open');
  await panel.send({ type: 'vote', id: 'PP-031', vote: 'approve' });
  const after = panel.posted.findLast((m) => m.type === 'approvals');
  assert.equal(after.notice, 'PP-031 approved.');
  assert.equal(after.gate.status, 'approved');
  const gate = (await k.request('/v1/approvals/PP-031')).body;
  assert.equal(gate.status, 'approved', 'the factory holds the vote');
  await until(() => captured.status.text === '$(kombuisco-mark)');
  assert.equal(captured.status.text, '$(kombuisco-mark)', 'nothing waits now');
});

test('R4.3: the run webview shows a run\'s card, steps and log', async () => {
  const started = (await k.request('/v1/runs', { method: 'POST', json: { kind: 'index-check' } })).body;
  await k.kombuisco.runs.settled();
  await captured.commands['kombuisco.openRun'](started.id);
  const panel = captured.panels.at(-1);
  assert.equal(panel.viewType, 'kombuisco.run');
  await panel.send({ type: 'ready' });
  const shown = panel.posted.find((m) => m.type === 'run');
  assert.equal(shown.card.id, started.id);
  assert.ok(Array.isArray(shown.steps));
});

test('K03: sign in keeps the factory token and its refresh token in SecretStorage; a wrong password is refused', async () => {
  captured.inputs.push('stevie@acme.example', 'wrong');
  await captured.commands['kombuisco.signIn']();
  assert.match(lastMessage().text, /password is wrong/);
  captured.secrets.clear();
  captured.inputs.push('stevie@acme.example', 'right');
  await captured.commands['kombuisco.signIn']();
  assert.equal(captured.secrets.get('kombuisco.token'), 'test-person');
  assert.equal(captured.secrets.get('kombuisco.refresh'), 'r1');
  assert.match(lastMessage().text, /Signed in to KombuisCo as Stevie/);
});

test('K03: an expired token is refreshed once, the new refresh token kept, and the call made again', async () => {
  captured.secrets.set('kombuisco.token', 'expired');
  captured.secrets.set('kombuisco.refresh', 'r1');
  calls.length = 0;
  const roots = await captured.tree.getChildren();
  assert.equal(roots[0].label, 'Waiting for me', 'the view works after the refresh');
  assert.ok(calls.includes('POST /v1/auth/refresh'));
  assert.equal(captured.secrets.get('kombuisco.token'), 'test-person');
  assert.equal(captured.secrets.get('kombuisco.refresh'), 'r2');
});

test('test script 2: a story opened from the tree, edited and saved at a stale revision offers Compare; nothing is lost', async () => {
  const uri = vscode.Uri.parse('kombuisco:/work-items/ST-312.md');
  const text = new TextDecoder().decode(await captured.fs.readFile(uri));
  assert.match(text, /^---\n[\s\S]*id: ST-312/);
  // Someone else changes the story after it was opened.
  const now = await k.request('/v1/work-items/ST-312');
  await k.request('/v1/work-items/ST-312', { method: 'PATCH', as: 'priya-s', headers: { 'if-match': now.headers.get('etag') }, json: { body: 'Priya\'s version.\n' } });
  const mine = text.replace(/## Acceptance criteria/, '## Acceptance criteria\n\n- Mine: the slot can move up to 2 hours before');
  captured.choices.push('Compare');
  const opened = captured.opened.length;
  await assert.rejects(captured.fs.writeFile(uri, new TextEncoder().encode(mine), { create: false, overwrite: true }), /Not saved: compare/);
  assert.match(captured.messages.findLast((m) => m.level === 'warning').text, /changed in the factory/);
  const diff = captured.executed.findLast((c) => c[0] === 'vscode.diff');
  assert.ok(diff, 'the merge view opens');
  const docs = captured.opened.slice(opened).map((d) => d.content);
  assert.ok(docs.some((d) => d.includes('Mine: the slot can move')), 'my version is kept in the compare view');
  assert.ok(docs.some((d) => d.includes('Priya\'s version.')), 'their version is shown beside it');
  assert.equal((await k.request('/v1/work-items/ST-312')).body.body, 'Priya\'s version.\n', 'nothing was overwritten');
  // Reapply mine saves my text over theirs, at the current revision.
  captured.choices.push('Reapply mine');
  await captured.fs.writeFile(uri, new TextEncoder().encode(mine), { create: false, overwrite: true });
  assert.match((await k.request('/v1/work-items/ST-312')).body.body, /Mine: the slot can move/);
});
