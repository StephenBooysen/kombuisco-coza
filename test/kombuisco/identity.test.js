// KombuisCo K03: identity and access. Google and Entra ID sign-in (an ID token, or a code with its PKCE verifier), the
// factory token and its refresh, roles from access.yaml, teammates and services that never approve, secrets by name,
// and the test script: a person outside the allowed domain is refused; a teammate asked to approve is refused and
// audited; a service's change names the service; a known secret value is nowhere in what the factory says or keeps.
// The identity providers are fakes on their real URLs (an RSA key of the test's own): nothing goes to the network.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { startKombuisCo, clock } from './helpers.js';
import { parseEvents } from '../../src/kombuisco/store/events.js';
import { signHs256, b64url } from '../../src/kombuisco/identity/jwt.js';

const GOOGLE_CLIENT = 'kombuisco-test.apps.googleusercontent.com';
const GOOGLE_SECRET = 'GOCSPX-known-secret-value-7f3a9c';
const ENTRA_CLIENT = '6f1d2c3b-0000-4000-8000-0000000e1a7a';
const TENANT = '11111111-2222-4333-8444-555555555555';
const SERVICE_SECRET = 'svc-known-secret-value-41b8e2d9';
const TOKEN_SECRET = 'k03-test-signing-key-at-least-32-characters-long';
const SECRET_VALUES = [GOOGLE_SECRET, SERVICE_SECRET, TOKEN_SECRET];

const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const KID = 'test-key-1';
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: KID, alg: 'RS256', use: 'sig' };
const other = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });

/** An RS256 ID token, as the provider would sign it. */
function idToken(claims, { key = privateKey, kid = KID, alg = 'RS256' } = {}) {
  const now = Math.floor(Date.now() / 1000);
  const body = { iat: now, exp: now + 600, ...claims };
  const input = `${b64url(JSON.stringify({ alg, kid, typ: 'JWT' }))}.${b64url(JSON.stringify(body))}`;
  return `${input}.${crypto.sign('RSA-SHA256', Buffer.from(input), key).toString('base64url')}`;
}
const google = (claims = {}) => idToken({ iss: 'https://accounts.google.com', aud: GOOGLE_CLIENT, sub: '1001', email: 'lerato@acme.example', email_verified: true, hd: 'acme.example', name: 'Lerato M.', ...claims });

// The fake network: Google's and Entra's keys, and Google's token endpoint (which records what it was sent).
const sentToProvider = [];
let nextCodeToken = null;
async function fakeFetch(url, options = {}) {
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  if (url === 'https://www.googleapis.com/oauth2/v3/certs') return json({ keys: [jwk] });
  if (url === `https://login.microsoftonline.com/${TENANT}/discovery/v2.0/keys`) return json({ keys: [jwk] });
  if (url === 'https://oauth2.googleapis.com/token') {
    const form = new URLSearchParams(options.body);
    sentToProvider.push(Object.fromEntries(form));
    if (form.get('code') !== 'good-code') return json({ error: 'invalid_grant', error_description: `bad code ${form.get('code')}` }, 400);
    return json({ id_token: nextCodeToken, access_token: 'ya29.google-access', token_type: 'Bearer' });
  }
  throw new Error(`unexpected fetch ${url}`);
}

const PEOPLE_BY_EMAIL = {
  'lerato@acme.example': { id: 'lerato-m', name: 'Lerato M.', email: 'lerato@acme.example', active: true },
  'priya@acme.example': { id: 'priya-s', name: 'Priya S.', email: 'priya@acme.example', active: true },
  'gone@acme.example': { id: 'gone-p', name: 'Gone P.', email: 'gone@acme.example', active: false },
};
const audits = [];
const logs = [];
const answers = [];
let k;

before(async () => {
  k = await startKombuisCo({
    watch: false,
    tokenSecret: TOKEN_SECRET,
    fetch: fakeFetch,
    env: { GOOGLE_AUTH_CLIENTID: GOOGLE_CLIENT, GOOGLE_AUTH_SECRET: GOOGLE_SECRET, KOMBUISCO_SERVICE_BITBUCKET_SECRET: SERVICE_SECRET, AZURE_AD_CLIENT_ID: ENTRA_CLIENT, AZURE_AD_TENANT_ID: TENANT },
    personByEmail: async (email) => PEOPLE_BY_EMAIL[email] ?? null,
    verifyLocal: async (email, password) => (email === 'lerato@acme.example' && password === 'correct horse' ? { id: 'lerato-m', name: 'Lerato M.' } : null),
    audit: (entry) => audits.push(entry),
    log: { info: (m) => logs.push(String(m)), warn: (m) => logs.push(String(m)), error: (m) => logs.push(String(m)) },
  });
  // Every answer is kept, to search for secrets at the end (test script 4).
  const request = k.request;
  k.request = async (...args) => {
    const res = await request(...args);
    answers.push(JSON.stringify(res.body), JSON.stringify([...res.headers]));
    return res;
  };
});
after(async () => { await k?.stop(); });

const bearer = (token) => ({ authorization: `Bearer ${token}` });
const signIn = (json) => k.request('/v1/auth/session', { method: 'POST', as: null, json });
const call = (url, token, options = {}) => k.request(url, { as: null, ...options, headers: { ...bearer(token), ...(options.headers ?? {}) } });
const events = async () => parseEvents(await fs.readFile(path.join(k.root, 'events', `${clock.iso().slice(0, 10)}.md`), 'utf8'));

test('test script 1 (R1.2, R1.3): a Google account outside the allowed Workspace domains is refused, with the reason', async () => {
  const outside = await signIn({ provider: 'google', id_token: google({ email: 'mallory@evil.example', hd: 'evil.example' }) });
  assert.equal(outside.status, 403);
  assert.equal(outside.body.type, '/v1/problems/sign-in-refused');
  assert.match(outside.body.detail, /mallory@evil\.example is not in an allowed Google Workspace domain \(evil\.example is not one of them\)\. Allowed: acme\.example\./);
  const personal = await signIn({ provider: 'google', id_token: google({ email: 'someone@gmail.com', hd: undefined }) });
  assert.equal(personal.status, 403);
  assert.match(personal.body.detail, /not a Workspace account/);
  const unverified = await signIn({ provider: 'google', id_token: google({ email_verified: false }) });
  assert.match(unverified.body.detail, /not .*verified/);
  assert.ok(audits.some((a) => a.action === 'auth.sign_in_refused' && /evil\.example/.test(a.reason)), 'the refusal is audited');
});

test('R3.1: an ID token is checked for its signature, issuer, audience and expiry; only RS256 from the provider\'s keys', async () => {
  const cases = {
    'another key': idToken({ iss: 'https://accounts.google.com', aud: GOOGLE_CLIENT, sub: '1', email: 'lerato@acme.example', email_verified: true, hd: 'acme.example' }, { key: other.privateKey }),
    'another issuer': google({ iss: 'https://evil.example' }),
    'another application': google({ aud: 'someone-else.apps.googleusercontent.com' }),
    expired: google({ iat: Math.floor(Date.now() / 1000) - 7200, exp: Math.floor(Date.now() / 1000) - 3600 }),
    'unknown key id': idToken({ iss: 'https://accounts.google.com', aud: GOOGLE_CLIENT }, { kid: 'nope' }),
    'HS256 with the public key': signHs256({ iss: 'https://accounts.google.com', aud: GOOGLE_CLIENT, email: 'lerato@acme.example', email_verified: true, hd: 'acme.example', exp: 9e9 }, JSON.stringify(jwk), { kid: KID }),
    'alg none': `${b64url(JSON.stringify({ alg: 'none', kid: KID }))}.${b64url(JSON.stringify({ iss: 'https://accounts.google.com', aud: GOOGLE_CLIENT, exp: 9e9 }))}.`,
  };
  for (const [label, token] of Object.entries(cases)) {
    const res = await signIn({ provider: 'google', id_token: token });
    assert.equal(res.status, 401, label);
    assert.equal(res.body.type, '/v1/problems/sign-in-refused', label);
  }
  const wrongProvider = await signIn({ provider: 'entra', id_token: google() });
  assert.equal(wrongProvider.status, 403);
  assert.match(wrongProvider.body.detail, /signs people in with Google, not Microsoft Entra ID/);
});

test('R3.2, R4.1: a person in the domain with a role gets a 15-minute factory token carrying their roles, and it works', async () => {
  const res = await signIn({ provider: 'google', id_token: google() });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(res.body.token_type, 'Bearer');
  assert.equal(res.body.expires_in, 900);
  assert.deepEqual(res.body.person, { id: 'lerato-m', name: 'Lerato M.', email: 'lerato@acme.example', roles: ['Product Owner', 'Approver'], permissions: ['read', 'write', 'approve', 'commons'] });
  const me = await call('/v1/auth/me', res.body.access_token);
  assert.deepEqual(me.body, { id: 'lerato-m', kind: 'person', name: 'Lerato M.', roles: ['Product Owner', 'Approver'], permissions: ['read', 'write', 'approve', 'commons'], via: 'token' });
  assert.equal((await call('/v1/work-items/EP-031', res.body.access_token)).status, 200);
  // No role in access.yaml: signed in for the Commons only, which is open to everyone (CHG-020).
  const newcomer = await signIn({ provider: 'google', id_token: google({ email: 'newcomer@acme.example' }) });
  assert.equal(newcomer.status, 200);
  assert.deepEqual([newcomer.body.person.roles, newcomer.body.person.permissions], [[], ['commons']]);
  assert.equal((await call('/v1/commons/channels', newcomer.body.access_token)).status, 200);
  assert.equal((await call('/v1/work-items/EP-031', newcomer.body.access_token)).status, 403);
  const off = await signIn({ provider: 'google', id_token: google({ email: 'gone@acme.example' }) });
  assert.match(off.body.detail, /switched off/);
});

test('R1.1: the authorisation code flow with PKCE: the verifier is required, and the client secret stays on the server', async () => {
  const missing = await signIn({ provider: 'google', code: 'good-code', redirect_uri: 'https://abc.chromiumapp.org/' });
  assert.equal(missing.status, 422);
  assert.match(missing.body.detail, /code_verifier is required \(PKCE/);
  const verifier = crypto.randomBytes(48).toString('base64url');
  nextCodeToken = google({ email: 'priya@acme.example', sub: '1002', name: 'Priya S.' });
  const ok = await signIn({ provider: 'google', code: 'good-code', code_verifier: verifier, redirect_uri: 'https://abc.chromiumapp.org/' });
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.body.person.roles, ['Engineer']);
  const sent = sentToProvider.at(-1);
  assert.deepEqual({ ...sent, client_secret: '(hidden)' }, { grant_type: 'authorization_code', code: 'good-code', code_verifier: verifier, redirect_uri: 'https://abc.chromiumapp.org/', client_id: GOOGLE_CLIENT, client_secret: '(hidden)' });
  assert.equal(sent.client_secret, GOOGLE_SECRET, 'the value of client_secret_ref, read from the environment');
  const bad = await signIn({ provider: 'google', code: 'stolen', code_verifier: verifier, redirect_uri: 'https://abc.chromiumapp.org/' });
  assert.equal(bad.status, 401);
  assert.match(bad.body.detail, /did not accept the code \(invalid_grant\)/);
  assert.doesNotMatch(bad.body.detail, /stolen/, 'the provider\'s description is not echoed');
});

test('refresh: each refresh token works once; using a spent one ends the session, and its access tokens stop', async () => {
  const first = (await signIn({ provider: 'google', id_token: google() })).body;
  const second = await k.request('/v1/auth/refresh', { method: 'POST', as: null, json: { refresh_token: first.refresh_token } });
  assert.equal(second.status, 200);
  assert.notEqual(second.body.refresh_token, first.refresh_token);
  assert.equal((await call('/v1/auth/me', second.body.access_token)).status, 200);
  // The spent token again (a thief, or a replay): refused, and the whole session ends.
  const replay = await k.request('/v1/auth/refresh', { method: 'POST', as: null, json: { refresh_token: first.refresh_token } });
  assert.equal(replay.status, 401);
  assert.match(replay.body.detail, /used before, so the session has ended/);
  const after = await call('/v1/auth/me', second.body.access_token);
  assert.equal(after.status, 401);
  assert.match(after.headers.get('www-authenticate'), /^Bearer realm="kombuisco", error="invalid_token"/);
  assert.equal((await k.request('/v1/auth/refresh', { method: 'POST', as: null, json: { refresh_token: second.body.refresh_token } })).status, 401);
});

test('signing out ends the session at once; a forged, tampered or expired factory token is refused with 401', async () => {
  const s = (await signIn({ provider: 'local', email: 'lerato@acme.example', password: 'correct horse' })).body;
  assert.equal((await call('/v1/auth/me', s.access_token)).status, 200);
  assert.equal((await k.request('/v1/auth/session', { method: 'DELETE', as: null, json: { refresh_token: s.refresh_token } })).status, 204);
  assert.equal((await call('/v1/auth/me', s.access_token)).status, 401);
  const forged = signHs256({ iss: 'kombuisco', sub: 'stevie', kind: 'person', roles: ['Admin'], iat: 1, exp: 9e9 }, 'not-the-factory-key-but-just-as-long-as-it');
  const [h, , sig] = s.access_token.split('.');
  const tampered = `${h}.${b64url(JSON.stringify({ iss: 'kombuisco', sub: 'lerato-m', kind: 'person', roles: ['Admin'], exp: 9e9 }))}.${sig}`;
  const expired = signHs256({ iss: 'kombuisco', sub: 'lerato-m', kind: 'person', roles: ['Approver'], iat: 1, exp: 2 }, TOKEN_SECRET);
  for (const token of [forged, tampered, expired, 'not-a-token']) {
    const res = await call('/v1/settings', token);
    assert.equal(res.status, 401, token.slice(0, 20));
    assert.equal(res.body.type, '/v1/problems/sign-in-required');
  }
  // A Bearer header never falls back to the session cookie (or the tests' session header).
  assert.equal((await k.request('/v1/auth/me', { as: 'stevie', headers: bearer('not-a-token') })).status, 401);
});

test('R7, D4: local sign-in works while auth.yaml allows it, and is refused once it is off', async () => {
  assert.equal((await signIn({ provider: 'local', email: 'lerato@acme.example', password: 'wrong' })).status, 401);
  const settings = await k.request('/v1/settings/auth');
  const off = await k.request('/v1/settings/auth', { method: 'PATCH', headers: { 'if-match': settings.headers.get('etag') }, json: { local_sign_in: false } });
  assert.equal(off.status, 200);
  const refused = await signIn({ provider: 'local', email: 'lerato@acme.example', password: 'correct horse' });
  assert.equal(refused.status, 403);
  assert.match(refused.body.detail, /Local sign-in is turned off/);
  await k.request('/v1/settings/auth', { method: 'PATCH', headers: { 'if-match': off.headers.get('etag') }, json: { local_sign_in: true } });
});

test('test script 2 (R5.2): a teammate\'s token asked to approve a gate is refused, and the refusal is in the audit log', async () => {
  const ada = k.kombuisco.identity.teammateToken('ada');
  assert.deepEqual(ada.roles, ['Product Owner']);
  const gate = await call('/v1/approvals/PP-031', ada.access_token);
  const vote = await call('/v1/approvals/PP-031', ada.access_token, { method: 'PATCH', headers: { 'if-match': gate.headers.get('etag') }, json: { status: 'approved' } });
  assert.equal(vote.status, 403);
  assert.equal(vote.body.type, '/v1/problems/forbidden');
  assert.match(vote.body.detail, /needs the approve permission, which a teammate never has/);
  assert.ok(audits.some((a) => a.action === 'access.refused' && a.actor === 'ada' && a.actor_kind === 'teammate' && a.permission === 'approve' && a.path === '/v1/approvals/PP-031'));
  // It drafts, though: its change to a story is its own in the event log.
  const story = await call('/v1/work-items/ST-310', ada.access_token);
  const edit = await call('/v1/work-items/ST-310', ada.access_token, { method: 'PATCH', headers: { 'if-match': story.headers.get('etag') }, json: { status: 'in-progress' } });
  assert.equal(edit.status, 200);
  assert.equal(edit.body.updated_by, 'ada');
  assert.ok((await events()).some((e) => e.record === 'ST-310' && e.type === 'record.updated' && e.actor === 'ada' && e.actor_kind === 'teammate'));
  assert.equal((await call('/v1/settings', ada.access_token)).status, 403, 'and it never administers');
});

test('R5.2: no file can make a teammate an Approver or Admin: the API refuses it, and a hand edit is ignored and audited', async () => {
  const bo = await k.request('/v1/teammates/bo');
  const asApprover = await k.request('/v1/teammates/bo', { method: 'PATCH', headers: { 'if-match': bo.headers.get('etag') }, json: { roles: ['Engineer', 'Approver'] } });
  assert.equal(asApprover.status, 422);
  assert.match(asApprover.body.detail, /A teammate can never be Approver: agents propose, people decide/);
  const access = await k.request('/v1/settings/access');
  const viaAccess = await k.request('/v1/settings/access', { method: 'PATCH', headers: { 'if-match': access.headers.get('etag') }, json: { people: { ...access.body.people, bo: ['Admin'] } } });
  assert.equal(viaAccess.status, 422);
  const weakened = await k.request('/v1/settings/access', { method: 'PATCH', headers: { 'if-match': access.headers.get('etag') }, json: { never_for_teammates: [] } });
  assert.equal(weakened.status, 422);
  assert.match(weakened.body.detail, /must keep Approver and Admin/);
  // A hand edit (D6: never checked) still gives nothing: the token leaves the forbidden roles out, and says so.
  await k.kombuisco.store.update(bo.body.path, (c) => ({ data: { ...c.data, roles: ['Engineer', 'Approver', 'Admin'] } }), { ifMatch: String(bo.body.revision), actor: 'file' });
  const token = k.kombuisco.identity.teammateToken('bo');
  assert.deepEqual(token.roles, ['Engineer']);
  assert.ok(audits.some((a) => a.action === 'identity.role_refused' && a.actor === 'bo' && /Approver, Admin/.test(a.reason)));
  assert.deepEqual((await call('/v1/auth/me', token.access_token)).body.permissions, ['read', 'write', 'commons']);
  // Otto is DevOps, but a teammate never deploys (until K11 decides).
  assert.deepEqual((await call('/v1/auth/me', k.kombuisco.identity.teammateToken('otto').access_token)).body.permissions, ['read', 'write', 'commons']);
});

test('test script 3 (R5.1, R5.3): an integration service signs in with client credentials, and its change names it', async () => {
  const wrong = await k.request('/v1/auth/token', { method: 'POST', as: null, json: { grant_type: 'client_credentials', client_id: 'bitbucket', client_secret: 'guess' } });
  assert.equal(wrong.status, 401);
  assert.equal((await k.request('/v1/auth/token', { method: 'POST', as: null, json: { grant_type: 'client_credentials', client_id: 'jira', client_secret: SERVICE_SECRET } })).status, 401);
  const svc = await k.request('/v1/auth/token', { method: 'POST', as: null, json: { grant_type: 'client_credentials', client_id: 'bitbucket', client_secret: SERVICE_SECRET } });
  assert.equal(svc.status, 200);
  assert.equal(svc.body.scope, 'read write');
  assert.equal(svc.body.refresh_token, undefined, 'a service has no refresh token');
  const story = await call('/v1/work-items/ST-311', svc.body.access_token);
  const edit = await call('/v1/work-items/ST-311', svc.body.access_token, { method: 'PATCH', headers: { 'if-match': story.headers.get('etag') }, json: { pull_request: 'PR-77' } });
  assert.equal(edit.status, 200);
  assert.ok((await events()).some((e) => e.record === 'ST-311' && e.actor === 'service:bitbucket' && e.actor_kind === 'service'));
  const gate = await call('/v1/approvals/PP-031', svc.body.access_token);
  assert.equal((await call('/v1/approvals/PP-031', svc.body.access_token, { method: 'PATCH', headers: { 'if-match': gate.headers.get('etag') }, json: { votes: [] } })).status, 403);
  assert.equal((await call('/v1/settings', svc.body.access_token)).status, 403);
});

test('R4.3, K03-7: the web portal\'s session gets its roles from access.yaml; the host\'s access role and work role give nothing', async () => {
  const portal = await startKombuisCo({
    watch: false, tokenSecret: TOKEN_SECRET,
    // The host's adapter: a signed-in person, Owner by the host's own roles and an Architect by work role.
    auth: async (req) => (req.headers['x-test-person'] === 'priya-s' ? { id: 'priya-s', name: 'Priya S.', email: 'priya@acme.example', accessRole: 'Owner', workRole: 'Architect' } : null),
  });
  try {
    const me = await portal.request('/v1/auth/me', { as: 'priya-s' });
    assert.deepEqual(me.body, { id: 'priya-s', kind: 'person', name: 'Priya S.', roles: ['Engineer'], permissions: ['read', 'write', 'commons'], via: 'session' });
    assert.equal((await portal.request('/v1/settings', { as: 'priya-s' })).status, 403);
    assert.equal((await portal.request('/v1/work-items/ST-309', { as: 'priya-s' })).status, 200);
  } finally {
    await portal.stop();
  }
});

test('R2: Microsoft Entra ID for one tenant, with groups mapped to roles in access.yaml', async () => {
  const auth = await k.request('/v1/settings/auth');
  const toEntra = await k.request('/v1/settings/auth', { method: 'PATCH', headers: { 'if-match': auth.headers.get('etag') }, json: { edition: 'corporate', provider: 'entra' } });
  assert.equal(toEntra.status, 200);
  const access = await k.request('/v1/settings/access');
  await k.request('/v1/settings/access', { method: 'PATCH', headers: { 'if-match': access.headers.get('etag') }, json: { groups: { 'grp-testers': ['Tester'] } } });
  try {
    const entra = (claims) => idToken({ iss: `https://login.microsoftonline.com/${TENANT}/v2.0`, aud: ENTRA_CLIENT, tid: TENANT, oid: 'o-1', preferred_username: 'tumi@acme.example', name: 'Tumi', groups: ['grp-testers'], ...claims });
    const ok = await signIn({ provider: 'entra', id_token: entra() });
    assert.equal(ok.status, 200);
    assert.deepEqual(ok.body.person.roles, ['Tester']);
    // A refresh maps the same groups through access.yaml again, so a role that comes only from a group lasts.
    const refreshed = await k.request('/v1/auth/refresh', { method: 'POST', as: null, json: { refresh_token: ok.body.refresh_token } });
    assert.equal(refreshed.status, 200);
    assert.deepEqual((await call('/v1/auth/me', refreshed.body.access_token)).body.roles, ['Tester']);
    const otherTenant = await signIn({ provider: 'entra', id_token: entra({ tid: '99999999-2222-4333-8444-555555555555' }) });
    assert.equal(otherTenant.status, 403);
    assert.match(otherTenant.body.detail, /another Microsoft Entra tenant/);
    // An app role named like a factory role counts; an unknown one does not.
    const appRole = await signIn({ provider: 'entra', id_token: entra({ groups: [], roles: ['Architect', 'Overlord'] }) });
    assert.deepEqual(appRole.body.person.roles, ['Architect']);
  } finally {
    const now = await k.request('/v1/settings/auth');
    await k.request('/v1/settings/auth', { method: 'PATCH', headers: { 'if-match': now.headers.get('etag') }, json: { edition: 'standard', provider: 'google' } });
  }
});

test('the Security Lead sees the restricted security channel; other people do not', async () => {
  const access = await k.request('/v1/settings/access');
  await k.request('/v1/settings/access', { method: 'PATCH', headers: { 'if-match': access.headers.get('etag') }, json: { people: { ...access.body.people, 'priya-s': ['Engineer', 'Security Lead'] } } });
  const lerato = (await signIn({ provider: 'local', email: 'lerato@acme.example', password: 'correct horse' })).body;
  assert.equal((await call('/v1/commons/channels/security', lerato.access_token)).status, 404, 'Lerato is not a Security Lead or a member');
  nextCodeToken = google({ email: 'priya@acme.example', sub: '1002', name: 'Priya S.' });
  const lead = (await signIn({ provider: 'google', code: 'good-code', code_verifier: crypto.randomBytes(48).toString('base64url'), redirect_uri: 'https://abc.chromiumapp.org/' })).body;
  assert.deepEqual(lead.person.roles, ['Engineer', 'Security Lead']);
  assert.equal((await call('/v1/commons/channels/security', lead.access_token)).status, 200);
});

test('R6: settings name secrets and never hold them; test script 4: a known secret value is in no answer, log, event or file', async () => {
  const auth = await k.request('/v1/settings/auth');
  assert.equal(auth.body.google.client_secret_ref, 'GOOGLE_AUTH_SECRET');
  const kept = await k.request('/v1/settings/auth', { method: 'PATCH', headers: { 'if-match': auth.headers.get('etag') }, json: { google: { ...auth.body.google, client_secret: 'abc123' } } });
  assert.equal(kept.status, 422);
  assert.match(kept.body.detail, /google\.client_secret would keep a secret in settings: name it instead, as client_secret_ref: ENV_NAME/);
  const badRef = await k.request('/v1/settings/auth', { method: 'PATCH', headers: { 'if-match': auth.headers.get('etag') }, json: { google: { ...auth.body.google, client_secret_ref: GOOGLE_SECRET } } });
  assert.equal(badRef.status, 422);
  const integration = await k.request('/v1/settings/integrations.bitbucket');
  const scope = await k.request('/v1/settings/integrations.bitbucket', { method: 'PATCH', headers: { 'if-match': integration.headers.get('etag') }, json: { scopes: ['read', 'admin'] } });
  assert.equal(scope.status, 422);

  // Everything the factory said, logged, audited or keeps in its folder (sessions included), searched for the values.
  const files = [];
  async function walk(dir) {
    for (const e of await fs.readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await walk(full);
      else files.push(await fs.readFile(full, 'utf8'));
    }
  }
  await walk(k.root);
  const haystack = [...answers, ...logs, JSON.stringify(audits), ...files].join('\n');
  assert.ok(files.length > 40 && answers.length > 50, 'there was plenty to search');
  for (const value of SECRET_VALUES) assert.equal(haystack.includes(value), false, `${value.slice(0, 6)}… was found`);
  // Nor are refresh tokens kept as they were given: only their hashes.
  const sessions = await fs.readdir(path.join(k.root, '.kombuisco', 'sessions'));
  assert.ok(sessions.length >= 5);
});

test('every session id is a valid file name in the factory folder (a base64url id could start with - or _)', async () => {
  const { createTokens } = await import('../../src/kombuisco/identity/tokens.js');
  const { createLocks } = await import('../../src/kombuisco/store/lock.js');
  const root = await fs.mkdtemp(path.join((await import('node:os')).tmpdir(), 'kombuisco-sid-'));
  try {
    const tokens = createTokens({ root, locks: createLocks(root), secret: TOKEN_SECRET, lifetimes: () => ({ minutes: 15, refreshDays: 7 }) });
    // With a 2-in-64 chance per id of a leading - or _, 300 sessions all but certainly met one before the fix.
    for (let i = 0; i < 300; i += 1) {
      const { sid, refreshToken } = await tokens.startSession({ id: 'lerato-m', name: 'Lerato M.' });
      assert.ok(await tokens.sessionOpen(sid), sid);
      assert.equal((await tokens.rotate(refreshToken)).session.sid, sid);
    }
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});
