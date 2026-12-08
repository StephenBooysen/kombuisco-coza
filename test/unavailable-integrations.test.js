// CHG-009: KombuisCo has no mock integrations. Started as a person would start it in development (dev sign-in, nothing
// handed in), every integration not built yet says Unavailable, and nothing pretends: no Teams simulator at /dev/teams,
// no scanner, no test runner, no provisioner, no deployer, no monitor.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.js';

let app;
let stevie;
before(async () => {
  app = await startApp({
    adapters: {},
    hostedApps: [
      { package: 'nooblyjs-ai-factory', mountPath: '/factory', enabled: true },
      { package: 'nooblyjs-ai-infrastructure', mountPath: '/infrastructure', enabled: true },
      { package: 'nooblyjs-ai-security', mountPath: '/security', enabled: true },
      { package: 'nooblyjs-ai-operations', mountPath: '/operations', enabled: true },
    ],
  });
  stevie = app.client();
  await stevie.signIn('stevie');
});
after(async () => { await app?.stop(); });

test('no Teams simulator: no dev key, no /dev/teams, and the Dev module does not list it', async () => {
  assert.equal(app.noobly.simulator, null);
  assert.equal(app.noobly.devKey, null);
  assert.equal((await stevie.request('/api/v1/dev/teams/sim-on-call')).status, 404);
  const dev = app.noobly.shell.list().find((a) => a.mountPath === '/dev');
  assert.ok(dev, 'the Dev module is there with dev sign-in');
  assert.ok(!dev.nav.some((n) => n.key === 'teams'), 'no Teams simulator row');
});

test('scanning, testing in environments, provisioning, deploying and monitoring each say Unavailable', async () => {
  const security = (await stevie.json('/security/api/v1/about')).body;
  assert.deepEqual([security.scanner, security.scanning], [null, false]);
  const quality = (await stevie.json('/factory/quality/api/v1/about')).body;
  assert.equal(quality.testing, false);
  const infra = (await stevie.json('/infrastructure/api/v1/about')).body;
  assert.deepEqual([infra.provisioner, infra.provisioning], [null, false]);
  const ops = (await stevie.json('/operations/api/v1/about')).body;
  assert.deepEqual([ops.deploying, ops.monitoring], [false, false]);
  const policies = (await stevie.json('/operations/api/v1/policies')).body;
  assert.match(policies.deployer.text, /Deploying is unavailable/);
  assert.match(policies.monitor.text, /Monitoring is unavailable/);
});
