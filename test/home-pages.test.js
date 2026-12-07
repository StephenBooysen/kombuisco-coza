// BUG-005: Home · For you said "Home couldn't show this page." for an Architect: the page read a panel (models, the
// wiki's "Models to review") that the API stopped sending with CHG-003. The For you pages are drawn in the browser, so
// this checks their contract instead: for every work role with a layout, each `data.panels.<key>` its page reads is in
// GET /api/v1/home/for-you's answer, for both scopes.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { startApp } from './helpers.js';

const PAGES = new URL('../public/js/pages/home/', import.meta.url);

/** The work roles with a layout, and the page each one loads (LAYOUTS in for-you.js). */
async function layouts() {
  const text = await fs.readFile(new URL('for-you.js', PAGES), 'utf8');
  return [...text.matchAll(/'?([\w-]+)'?: \(\) => import\('\.\/(for-you-[\w-]+\.js)'\)/g)].map(([, role, page]) => ({ role, page }));
}

/** The panels a page reads: every data.panels.<key>. */
async function panelsRead(page) {
  const text = await fs.readFile(new URL(page, PAGES), 'utf8');
  return [...new Set([...text.matchAll(/data\.panels\.(\w+)/g)].map((m) => m[1]))].sort();
}

let env;
let stevie;
before(async () => {
  env = await startApp();
  stevie = env.client();
  await stevie.signIn('stevie');
});
after(() => env?.stop());

test('BUG-005: each For you page reads only panels the API sends, for every work role with a layout', async () => {
  const roles = await layouts();
  assert.ok(roles.some((r) => r.role === 'architect'), 'the Architect layout is listed');
  for (const { role, page } of roles) {
    const chosen = await stevie.request('/api/v1/me/onboarding', { method: 'POST', json: { workRole: role, teams: [] } });
    assert.ok(chosen.ok, `${role}: onboarding answered ${chosen.status}`);
    const read = await panelsRead(page);
    for (const scope of ['mine', 'all']) {
      const { status, body } = await stevie.json(`/api/v1/home/for-you?scope=${scope}`);
      assert.equal(status, 200, `${role} (${scope})`);
      assert.equal(body.layout, role, `${role} (${scope}) gets its own layout`);
      const missing = read.filter((key) => !(key in (body.panels ?? {})));
      assert.deepEqual(missing, [], `${page} reads panels the API does not send for ${role} (${scope})`);
    }
  }
});
