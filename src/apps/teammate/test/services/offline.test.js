// CHG-007: a teammate with no model to run on (no provider configured) shows as Offline wherever it is listed, other
// apps see it can't take work and why, and a task for it is refused before anything is billed.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from '../helpers.js';
import { createProviders } from '../../src/services/providers/index.js';

let app;
before(async () => {
  // No AI_PROVIDER and no credentials: no model for anyone.
  app = await startApp({ providers: createProviders({ mode: '', env: { NODE_ENV: 'development' } }) });
});
after(() => app.close());

test('with no model configured every working teammate is Offline in the roster and on its profile', async () => {
  const { body } = await app.get('/api/v1/teammates');
  const working = body.teammates.filter((t) => t.status !== 'retired');
  assert.ok(working.length > 0);
  for (const t of working) {
    assert.equal(t.status, 'offline', `${t.name} is ${t.status}`);
    assert.match(t.currentTask, /no model is configured/);
  }
  const ada = body.teammates.find((t) => t.id === 'ada-quill');
  const profile = await app.get('/api/v1/teammates/ada-quill');
  assert.equal(profile.body.status, 'offline');
  assert.ok(['task', 'available', 'paused', 'off'].includes(profile.body.shiftStatus), 'the stored status is kept');
  assert.ok(ada);
});

test('other apps see an Offline teammate cannot take work, and a task is refused with no_model and nothing billed', async () => {
  const roster = await app.hostTasks.roster();
  const ada = roster.find((t) => t.id === 'ada-quill');
  assert.deepEqual([ada.status, ada.statusText, ada.canWork], ['offline', 'Offline', false]);
  assert.match(ada.unavailable, /Ada Quill is offline\. No model is configured/);
  assert.deepEqual(await app.hostTasks.availability('ada-quill'), { ok: false, code: 'no_model', message: ada.unavailable });
  await assert.rejects(
    app.hostTasks.runTask({ slug: 'ada-quill', workType: 'chat.reply', input: { task: 'Hello?' } }),
    (err) => err.status === 409 && err.code === 'no_model',
  );
});
