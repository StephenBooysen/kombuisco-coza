// nooblyjs-core's AI service in KombuisCo (D9): app.js creates it from AI_PROVIDER and hands it to the hosted apps as
// host.service('ai'). With AI_PROVIDER=claude-code (the local `claude` command, development only) every teammate's
// task is answered through it. A fake `claude` (test/fixtures/fake-claude.mjs) answers here: no model is called.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startApp, today } from './helpers.js';
import { loadConfig } from '../src/config.js';

const FAKE = fileURLToPath(new URL('./fixtures/fake-claude.mjs', import.meta.url));
let env;
let logDir;
let logFile;
const saved = {};
before(async () => {
  logDir = await fs.mkdtemp(path.join(os.tmpdir(), 'kombuisco-claude-'));
  logFile = path.join(logDir, 'calls.jsonl');
  // The AI service reads where `claude` is from the process's environment, as `npm start` would.
  for (const [k, v] of Object.entries({ CLAUDE_CODE_COMMAND: FAKE, FAKE_CLAUDE_LOG: logFile, CLAUDE_CODE_MODEL: '' })) { saved[k] = process.env[k]; process.env[k] = v; }
  env = await startApp({
    env: { AI_PROVIDER: 'claude-code' },
    hostedApps: [{ package: 'nooblyjs-ai-teammate', mountPath: '/teammates', enabled: true }],
  });
});
after(async () => {
  await env?.stop();
  for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  await fs.rm(logDir, { recursive: true, force: true });
});

test('app.js registers the AI service on the core registry as claude-code, and the host offers it as service "ai"', async () => {
  const registry = (await import('nooblyjs-core')).default;
  const registered = registry.getService('aiservice', 'claude-code', { instanceName: 'kombuisco' });
  assert.equal(registered.providerId_, 'claude-code');
  // The Teammates app says which provider serves its teammates.
  const c = env.client();
  await c.signIn('stevie');
  const health = await c.json('/teammates/api/v1/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.provider, 'claude-code');
});

test('a teammate task is answered by Claude Code through the AI service, and recorded with its model route', async () => {
  const result = await env.noobly.agents.runTask({
    slug: 'pip-okafor', workType: 'meeting.answer', itemId: 'PRD-031', system: 'teams',
    caller: { type: 'user', id: 'stevie', name: 'Stevie' }, billTo: { teamId: 'delivery-squad', teamName: 'Delivery squad' },
    input: { task: 'Who is the room booked for?' },
  });
  assert.match(result.output, /^Fake Claude Code \(claude-[a-z0-9-]+\) read: /);
  assert.match(result.modelRoute, /^claude-code\//);
  const calls = (await fs.readFile(logFile, 'utf8')).trim().split('\n').map((l) => JSON.parse(l));
  assert.ok(calls.some((c) => c.prompt.includes('Who is the room booked for?')), 'the task reached the claude command');
  for (const c of calls) {
    assert.equal(c.args[c.args.indexOf('--tools') + 1], '', 'no Claude Code tool is ever turned on');
    assert.match(c.cwd, /nooblyjs-claude-code-/, 'it runs in an empty folder, not in KombuisCo\'s');
  }
  const finished = (await today(env.store, 'events')).find((e) => e.type === 'teammate.task_finished' && e.payload.workId === result.workId);
  assert.equal(finished.actor, 'pip-okafor');
  assert.match(finished.payload.modelRoute, /^claude-code\//);
});

test('AI_PROVIDER=claude-code is refused when NODE_ENV=production', () => {
  assert.throws(() => loadConfig({ NODE_ENV: 'production', AI_PROVIDER: 'claude-code', SESSION_SECRET: 'x'.repeat(40), KOMBUISCO_TOKEN_SECRET: 'y'.repeat(40) }), /development only/);
});
