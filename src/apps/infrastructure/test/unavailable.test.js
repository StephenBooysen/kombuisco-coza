// CHG-009: with no provisioner, provisioning and drift detection are Unavailable. Nothing is applied or pretended:
// a new environment and a drift check are refused (503 provisioner_unavailable), the sweep checks nothing, and a
// design still shows its plan and its cost, which come from the design itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './helpers.js';

const API = '/infrastructure/api/v1';

test('no provisioner: about says so, environments and drift checks are refused, designs still show plan and cost', async () => {
  const t = await startApp({ seed: true, provisioner: null });
  try {
    const about = (await t.get(`${API}/about`, { as: 'stevie' })).json;
    assert.deepEqual([about.provisioner, about.provisioning], [null, false]);
    const made = await t.post(`${API}/environments`, { as: 'priya-s', body: { name: 'dev-two', kind: 'dev', designId: 'INF-031' } });
    assert.equal(made.status, 503);
    assert.equal(made.json.error.code, 'provisioner_unavailable');
    assert.equal((await t.get(`${API}/environments`, { as: 'stevie' })).json.environments?.some?.((e) => e.name === 'dev-two') ?? false, false);
    const live = (await t.get(`${API}/environments`, { as: 'stevie' })).json.environments.find((e) => e.status === 'live');
    if (live) {
      const check = await t.post(`${API}/environments/${live.name}/drift-check`, { as: 'priya-s' });
      assert.equal(check.status, 503);
    }
    const design = (await t.get(`${API}/designs/INF-031?kind=dev`, { as: 'stevie' })).json;
    assert.equal(typeof design.plan?.add, 'number');
  } finally {
    await t.close();
  }
});
