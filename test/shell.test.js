// The shell on the server: /api/v1/shell (the apps, the rail from shell.yaml, the words from copy.yaml, permissions),
// the status cards, the frame's status (K08), the frame for every UI route, and the UI kit and Kombuis's own browser files.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { startApp } from './helpers.js';

let env;
before(async () => {
  env = await startApp({
    hostedApps: [
      // Apps of their own again since CHG-009 (2026-10-21), before the Factory: listed but not installed here.
      { package: 'nooblyjs-ai-product', mountPath: '/product', enabled: false },
      { package: 'nooblyjs-ai-design', mountPath: '/design', enabled: false },
      { package: 'nooblyjs-ai-factory', mountPath: '/factory', enabled: false },
      { path: 'test/fixtures/hello-app', mountPath: '/hello', enabled: true },
      { path: 'test/fixtures/throwing-app', mountPath: '/throwing', enabled: true },
      { path: 'test/fixtures/broken-app', mountPath: '/broken', enabled: true },
    ],
  });
});
after(async () => { await env?.stop(); });

test('the apps in their order: Home, the Commons (CHG-005), the hosted apps with a UI (Product, Design, Factory first), Platform; API-only apps and folded apps are off', async () => {
  const c = env.client();
  await c.signIn('stevie');
  const { body } = await c.json('/api/v1/shell');
  const rail = body.apps.filter((a) => a.rail).map((a) => a.name);
  assert.deepEqual(rail, ['home', 'commons', 'product', 'design', 'factory', 'hello-app', 'throwing-app', 'broken-app', 'platform']);
  const by = Object.fromEntries(body.apps.map((a) => [a.name, a]));
  assert.equal(by.factory.state, 'not-installed');
  assert.equal(by.factory.phase, 7);
  assert.equal(by.factory.label, 'Factory');
  assert.equal(by['broken-app'].state, 'unavailable');
  assert.equal(by.workflows, undefined, 'the lifecycle engine is part of NooblyJS, not an app on the list');
  assert.equal(by.dev.rail, false, 'the dev app has no rail item');
  assert.equal(by.home.title, 'noobly');
  assert.deepEqual(by.home.nav.map((n) => n.key), ['for-you', 'overview', 'lifecycle', 'approvals', 'activity', 'metrics', 'teams']);
  // Product and Design are apps of their own (CHG-009; test/product.test.js has them running).
  assert.deepEqual([by.product.state, by.product.label, by.product.mountPath], ['not-installed', 'Product', '/product']);
  assert.deepEqual([by.design.state, by.design.label, by.design.mountPath], ['not-installed', 'Design', '/design']);
  assert.deepEqual([...new Set(by.platform.nav.map((n) => n.group))], ['Build', 'Govern']);
});

test('K08: the rail is shell.yaml\'s studio groups in order; a studio whose app is not installed keeps its items, marked; the Console is the Owner\'s', async () => {
  const owner = env.client();
  await owner.signIn('stevie');
  const { body } = await owner.json('/api/v1/shell');
  // Product, Design and the Factory are listed but not installed here; Security, Operations, Infrastructure and Teammates
  // aren't listed at all, so their studios go, except Ops' Containers page, which is Platform's.
  assert.deepEqual(body.rail.map((g) => g.key), ['home', 'product', 'design', 'build', 'ops', 'commons', 'console']);
  assert.deepEqual(body.rail.find((g) => g.key === 'ops').items.map((i) => i.href), ['/platform/containers']);
  const by = Object.fromEntries(body.rail.map((g) => [g.key, g]));
  assert.deepEqual(by.home.items.map((i) => i.label), ['For you', 'Approvals inbox', 'Activity', 'Metrics']);
  assert.equal(by.home.items.find((i) => i.label === 'Approvals inbox').badge, 'approvals');
  assert.ok(by.product.items.every((i) => i.state === 'not-installed'));
  assert.deepEqual(by.build.items.filter((i) => i.app === 'platform').map((i) => i.href), ['/platform/repositories']);
  assert.equal(by.commons.divider, true);
  assert.equal(body.copy.frame.search.shortcut, 'Ctrl K', 'the words come with the shell');
  const viewer = env.client();
  await viewer.signIn('naledi-k');
  const rail = (await viewer.json('/api/v1/shell')).body.rail;
  assert.ok(!rail.some((g) => g.key === 'console'));
  assert.ok(!rail.flatMap((g) => g.items).some((i) => i.href.startsWith('/platform/settings')));
});

test('K08: shell.yaml and copy.yaml are read from the data folder at each request; a broken shell.yaml falls back to the default rail', async () => {
  const c = env.client();
  await c.signIn('stevie');
  const words = await env.store.readYaml(['system', 'config', 'copy.yaml']);
  await env.store.writeYaml(['system', 'config', 'copy.yaml'], { frame: { search: { placeholder: 'Find anything in the factory' } } });
  const shell = await env.store.readYaml(['system', 'config', 'shell.yaml']);
  await env.store.writeYaml(['system', 'config', 'shell.yaml'], { groups: [shell.groups[0]] });
  try {
    let { body } = await c.json('/api/v1/shell');
    assert.equal(body.copy.frame.search.placeholder, 'Find anything in the factory');
    assert.equal(body.copy.frame.search.shortcut, 'Ctrl K', 'a line the data folder lacks keeps the default');
    assert.deepEqual(body.rail.map((g) => g.key), ['home']);
    await fs.writeFile(path.join(env.dataDir, 'system', 'config', 'shell.yaml'), 'groups: [ { key: home\n');
    ({ body } = await c.json('/api/v1/shell'));
    assert.equal(body.rail[0].key, 'home');
    assert.ok(body.rail.length > 3, 'the default rail');
  } finally {
    await env.store.writeYaml(['system', 'config', 'copy.yaml'], words);
    await env.store.writeYaml(['system', 'config', 'shell.yaml'], shell);
  }
});

test('K08: the frame\'s status (Needs you, the factory\'s card) and notices; a person\'s page', async () => {
  const c = env.client();
  await c.signIn('stevie');
  const frame = (await c.json('/api/v1/shell/frame')).body;
  assert.equal(frame.factory, null, 'the Factory is not installed here: no spend to show');
  assert.equal(typeof frame.waitingOnYou, 'number');
  const notices = await c.json('/api/v1/shell/notices');
  assert.equal(notices.status, 200);
  assert.ok(Array.isArray(notices.body.items));
  const person = await c.json('/api/v1/home/people/lerato-m');
  assert.equal(person.status, 200);
  assert.equal(person.body.name.length > 0, true);
  assert.equal(person.body.email, undefined, 'no email on a person\'s page');
  assert.ok(Array.isArray(person.body.teams));
  assert.equal((await c.json('/api/v1/home/people/nobody-here')).status, 404);
  assert.equal((await env.client().get('/api/v1/shell/frame')).status, 401);
  // The sidebar names the person's work role as work-roles.yaml does, not by its key.
  const lerato = env.client();
  await lerato.signIn('lerato-m');
  const me = (await lerato.json('/api/v1/shell')).body.person;
  assert.deepEqual([me.workRole, me.workRoleName], ['product-manager', 'Product manager']);
  // The portfolio switcher's list is Product Studio's: with no Product app here, there is none to choose.
  assert.deepEqual((await c.json('/api/v1/shell/portfolios')).body, { items: [] });
  assert.equal((await env.client().get('/api/v1/shell/portfolios')).status, 401);
});

test('the person gets their permissions for ctx.can(); an Owner has more than a Viewer', async () => {
  const owner = env.client();
  await owner.signIn('stevie');
  const viewer = env.client();
  await viewer.signIn('naledi-k');
  const o = (await owner.json('/api/v1/shell')).body.permissions;
  const v = (await viewer.json('/api/v1/shell')).body.permissions;
  assert.ok(o.includes('change-guardrails'));
  // A Viewer reads, and puts ideas forward in Product's ideas portal (Phase 25a).
  assert.deepEqual([...v].sort(), ['read', 'suggest']);
});

test('status cards come in the mockup shape', async () => {
  const c = env.client();
  await c.signIn('stevie');
  const { body } = await c.json('/api/v1/shell/status');
  assert.equal(body.home.card.pill.text, '1 app unavailable', 'broken-app is counted');
  assert.equal(body.home.card.items[0].label, 'Agents working now');
  assert.equal(body.home.card.meter.label, 'Spent today');
  assert.ok(body.platform.card);
});

test('every UI route answers with the frame; signed out it goes to /login', async () => {
  const c = env.client();
  await c.signIn('lerato-m');
  for (const p of ['/', '/home', '/home/approvals', '/product', '/product/specs/PRD-031', '/platform', '/platform/audit',
    '/dev/styleguide', '/factory', '/factory/runs/214', '/broken', '/broken/x', '/hello', '/hello/deep/link', '/throwing']) {
    const res = await c.get(p);
    assert.equal(res.status, 200, p);
    assert.match(await res.text(), /src="\/js\/frame\/frame\.js"/, `${p} is not the frame`);
  }
  const anon = await env.client().get('/product/specs/PRD-031');
  assert.equal(anon.status, 302);
  assert.match(anon.headers.get('location'), /^\/login\?next=/);
});

test('the frame says Kombuis (CHG-001): tab title, application name, favicon, rail mark; no NooblyJS a person can see', async () => {
  const c = env.client();
  await c.signIn('lerato-m');
  const page = await (await c.get('/home/approvals')).text();
  assert.match(page, /<title>Kombuis<\/title>/);
  assert.match(page, /<meta name="application-name" content="Kombuis">/);
  assert.match(page, /<link rel="icon" href="\/kombuisco\/brand\/favicon\/favicon\.svg" type="image\/svg\+xml">/);
  assert.match(page, /aria-label="Kombuis studios"/);
  assert.doesNotMatch(page, /NooblyJS/);
  const { body } = await c.json('/api/v1/shell');
  assert.deepEqual(body.brand, { name: 'Kombuis', logo: '/kombuisco/brand/kombuisco-mark-dark.svg', favicon: '/kombuisco/brand/favicon/favicon.svg' });
  for (const asset of [body.brand.logo, body.brand.favicon]) assert.equal((await c.get(asset)).status, 200, asset);
  const login = await (await env.client().get('/login')).text();
  assert.match(login, /Kombuis/);
  assert.doesNotMatch(login, /NooblyJS/);
});

test('the UI kit, the fonts and NooblyJS\'s modules are served with the right types', async () => {
  const c = env.client();
  const want = [
    ['/ui/css/tokens.css', /text\/css/], ['/ui/js/frame.js', /javascript/], ['/ui/js/components/index.js', /javascript/],
    ['/ui/fonts/figtree-latin-400-normal.woff2', /font\/woff2/], ['/ui/img/favicon.svg', /svg/],
    ['/js/modules/home.js', /javascript/], ['/js/pages/placeholder.js', /javascript/], ['/css/login.css', /text\/css/],
    ['/hello/js/module.js', /javascript/],
    // K08: the frame, the layouts and the clients' library, beside the components as in the extensions.
    ['/js/frame/frame.js', /javascript/], ['/css/frame.css', /text\/css/], ['/kombuisco/layouts/list.js', /javascript/],
    ['/kombuisco/layouts/layouts.css', /text\/css/], ['/kombuisco-client/views.js', /javascript/],
  ];
  for (const [p, type] of want) {
    const res = await c.get(p);
    assert.equal(res.status, 200, p);
    assert.match(res.headers.get('content-type'), type, p);
  }
  assert.equal((await c.get('/ui/')).status, 404, 'no directory listing or index page');
});

test('the sign-in page uses the UI kit', async () => {
  const html = await (await env.client().get('/login')).text();
  assert.match(html, /href="\/ui\/css\/tokens\.css"/);
  assert.match(html, /class="login__person"/);
});

test('the lifecycle engine is always there, with no hosted app at all: Overview has its counts and its API answers', async () => {
  const c = env.client();
  await c.signIn('stevie');
  const { status, body } = await c.json('/api/v1/home/overview');
  assert.equal(status, 200);
  assert.equal(body.lifecycle.summary, '15 items in flight across 2 systems. Four are waiting on you.');
  assert.equal(body.systems.length, 4);
  const items = await c.json('/workflows/api/v1/items');
  assert.equal(items.status, 200);
  assert.equal((await c.json('/api/v1/shell/status')).body.home.badges.approvals, 4);
  // An entry left in an older hosted-apps.yaml is ignored; nothing else may take its place.
  assert.equal((await env.client().get('/workflows/api/v1/items')).status, 401);
});
