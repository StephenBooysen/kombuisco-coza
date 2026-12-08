// KombuisCo K02 in the host (K02-1, K02-11): /v1 is mounted by src/noobly.js over DATA_DIR/kombuisco, the caller is the person
// signed in to the host, writes carry the CSRF header like every other change, and the API's permissions come from
// the person's access role. Every refusal is in the host's audit log.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { startApp, today, eventually } from '../helpers.js';

let app;
before(async () => { app = await startApp(); });
after(async () => { await app?.stop(); });

test('the factory folder is written into DATA_DIR/kombuisco on the first start, and /v1 answers there', async () => {
  assert.ok((await fs.stat(path.join(app.dataDir, 'system', 'kombuisco', 'settings', 'factory.yaml'))).isFile());
  assert.equal(app.noobly.kombuisco.root, path.join(app.dataDir, 'system', 'kombuisco'));
  const c = app.client();
  const anon = await c.get('/v1/work-items');
  assert.equal(anon.status, 401);
  assert.match(anon.headers.get('content-type'), /^application\/problem\+json/);
  assert.equal((await c.get('/v1/openapi.yaml')).status, 200, 'the contract needs no sign-in');
});

test('a signed-in person reads and writes through /v1; a write without the CSRF header is refused like any other', async () => {
  const c = app.client();
  await c.signIn('priya-s'); // Contributor: read and draft
  const { status, body } = await c.json('/v1/work-items?type=story');
  assert.equal(status, 200);
  assert.equal(body.total, 4);
  const noCsrf = await c.request('/v1/work-items/ST-311', { method: 'PATCH', csrf: false, headers: { 'if-match': '"1"' }, json: { status: 'in-progress' } });
  assert.equal(noCsrf.status, 403);
  const ok = await c.request('/v1/work-items/ST-311', { method: 'PATCH', headers: { 'if-match': '"1"' }, json: { status: 'in-progress' } });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).updated_by, 'priya-s');
});

test('K03: permissions come from the factory\'s access.yaml, never the host\'s access role; refusals are audited', async () => {
  // Naledi is a Viewer in the host but a Product Owner in the factory: she drafts through /v1.
  const naledi = app.client();
  await naledi.signIn('naledi-k');
  const drafted = await naledi.request('/v1/work-items', { method: 'POST', json: { type: 'idea', product: 'delivery', title: 'Lockers' } });
  assert.equal(drafted.status, 201);
  // Thabo is an Architect (and Approver): no settings. Stevie is the factory's Admin.
  const architect = app.client();
  await architect.signIn('thabo-n');
  const refused = await architect.get('/v1/settings');
  assert.equal(refused.status, 403);
  assert.equal((await refused.json()).type, '/v1/problems/forbidden');
  await eventually(async () => {
    const audit = await today(app.store, 'audit');
    assert.ok(audit.some((r) => r.action === 'access.refused' && r.actor === 'thabo-n' && r.actor_kind === 'person' && r.permission === 'admin' && r.system === 'kombuisco'));
  });
  const owner = app.client();
  await owner.signIn('stevie');
  const access = await owner.get('/v1/settings/access');
  assert.equal(access.status, 200);
  // Taken out of access.yaml (a merge patch: null removes), Naledi can no longer even read, whatever her host role.
  const changed = await owner.request('/v1/settings/access', { method: 'PATCH', headers: { 'if-match': access.headers.get('etag') }, json: { people: { 'naledi-k': null } } });
  assert.equal(changed.status, 200);
  assert.equal((await naledi.get('/v1/work-items')).status, 403);
});

test('K03: the factory API signs in with local accounts while auth.yaml allows it, without the CSRF header, and the token works', async () => {
  // Thabo's local account, with a password the test knows (the seed gives each one a random password).
  const authservice = app.noobly.authservice;
  await authservice.deleteUser('thabo-n@noobly.local');
  await authservice.createUser({ email: 'thabo-n@noobly.local', fullName: 'Thabo N.', password: 'KombuisCo-test-9!pass', role: 'user' });
  const c = app.client();
  const wrong = await c.request('/v1/auth/session', { method: 'POST', csrf: false, json: { provider: 'local', email: 'thabo-n@noobly.local', password: 'wrong' } });
  assert.equal(wrong.status, 401);
  assert.equal((await wrong.json()).type, '/v1/problems/sign-in-refused');
  const res = await c.request('/v1/auth/session', { method: 'POST', csrf: false, json: { provider: 'local', email: 'thabo-n@noobly.local', password: 'KombuisCo-test-9!pass' } });
  assert.equal(res.status, 200);
  const session = await res.json();
  assert.deepEqual(session.person.roles, ['Architect', 'Approver']);
  // With the token, a write needs no CSRF header and no cookie.
  const write = await fetch(`${app.base}/v1/work-items/ST-311`, { method: 'PATCH', headers: { authorization: `Bearer ${session.access_token}`, 'if-match': '"1"', 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Slot picker (reviewed)' }) });
  assert.ok([200, 409].includes(write.status), `answered ${write.status}`);
  const anon = await fetch(`${app.base}/v1/auth/me`, { headers: { authorization: 'Bearer nope' } });
  assert.equal(anon.status, 401);
  assert.match(anon.headers.get('www-authenticate'), /^Bearer/);
});
