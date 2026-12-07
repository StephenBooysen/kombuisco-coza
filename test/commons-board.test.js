// CHG-005: the Commons, the team message board, in the web portal. It took the wiki's place on the rail (CHG-003). The
// page reads and posts through the Factory API (/v1/commons) with the portal's own session and CSRF token, so this
// checks the rail entry, the frame at /commons, and a post written and read back the way the page does it.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startApp } from './helpers.js';
import { mentionsIn } from '../public/js/pages/commons/mentions.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let app;
before(async () => { app = await startApp(); });
after(async () => { await app?.stop(); });

test('the Commons is on the rail after Home, with Channels and For me, and /commons is a framed page', async () => {
  const c = app.client();
  await c.signIn('lerato-m');
  const { body } = await c.json('/api/v1/shell');
  const names = body.apps.map((a) => a.name);
  assert.equal(names[0], 'home');
  assert.equal(names[1], 'commons');
  const commons = body.apps.find((a) => a.name === 'commons');
  assert.deepEqual([commons.mountPath, commons.state, commons.label], ['/commons', 'ready', 'Commons']);
  assert.deepEqual(commons.nav.map((n) => n.key), ['channels', 'for-me']);
  for (const p of ['/commons', '/commons/for-me', '/commons/channels/epic-EP-031']) {
    const res = await c.get(p);
    assert.equal(res.status, 200, p);
    assert.match(res.headers.get('content-type'), /text\/html/, p);
  }
  // The module and its page and styles are served.
  for (const p of ['/js/modules/commons.js', '/js/pages/commons/board.js', '/js/pages/commons/mentions.js', '/css/commons.css']) assert.equal((await c.get(p)).status, 200, p);
});

test('a person signed in to the portal reads the channels and posts to the Commons through /v1, and the post comes back with its words', async () => {
  const c = app.client();
  await c.signIn('priya-s');
  const channels = (await c.json('/v1/commons/channels')).body.items.map((x) => x.id);
  assert.ok(channels.includes('epic-EP-031'), channels.join(', '));

  // A write without the CSRF token is refused, as on every other route.
  const forged = await c.request('/v1/commons/channels/epic-EP-031/posts', { method: 'POST', csrf: false, json: { kind: 'question', body: 'x' } });
  assert.equal(forged.status, 403);

  const posted = await c.request('/v1/commons/channels/epic-EP-031/posts', { method: 'POST', json: { kind: 'question', body: 'Can @forge draft the slot-hold tests?', mentions: ['forge'] } });
  assert.equal(posted.status, 201);
  const items = (await c.json('/v1/commons/channels/epic-EP-031/posts')).body.items;
  const mine = items.find((p) => p.author === 'priya-s' && p.kind === 'question');
  assert.equal(mine.body.trim(), 'Can @forge draft the slot-hold tests?');
  assert.deepEqual(mine.notify, ['forge']);
});

test('an @name in a post names only people and teammates the board knows, once each', () => {
  const known = new Set(['forge', 'priya-s', 'bo']);
  assert.deepEqual(mentionsIn('@forge and @priya-s, and @forge again; mail me@example.com and @nobody', known), ['forge', 'priya-s']);
  assert.deepEqual(mentionsIn('', known), []);
});

test('nothing on the rail or in the frame names the wiki any more', async () => {
  const c = app.client();
  await c.signIn('lerato-m');
  const { body } = await c.json('/api/v1/shell');
  assert.equal(body.apps.some((a) => a.mountPath === '/wiki' || /knowledge/i.test(`${a.name} ${a.label}`)), false);
  const seed = await fs.readFile(path.join(ROOT, 'src', 'seed', 'data', 'system', 'config', 'hosted-apps.yaml'), 'utf8');
  assert.equal(/knowledge|\/wiki/.test(seed), false);
});
