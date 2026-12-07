// AI_PROVIDER=claude-code: every teammate, whatever its model or route, is served by Claude Code on this computer,
// through the host's AI service when there is one (nooblyjs-core's, registered in app.js). A fake `claude` answers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createProviders } from '../../src/services/providers/index.js';

const FAKE = fileURLToPath(new URL('../../../../../test/fixtures/fake-claude.mjs', import.meta.url));
const MODELS = [
  { provider: 'anthropic', modelId: 'claude-sonnet-5-5', maxTokens: 16000 },
  { provider: 'bedrock', modelId: 'claude-opus-5-5' },
  { provider: 'openai', modelId: 'gpt-6-astra' },
];

test('claude-code serves every teammate through the AI service it is given, with the model id as --model', async () => {
  let asked = 0;
  const { createProvider } = await import('nooblyjs-core/ai/providers/index');
  const shared = createProvider('claude-code', { env: { CLAUDE_CODE_COMMAND: FAKE, PATH: process.env.PATH } });
  const aiservice = { provider: async () => { asked += 1; return shared; } };
  const providers = createProviders({ mode: 'claude-code', env: { NODE_ENV: 'development' }, aiservice });
  assert.equal(providers.describe(), 'claude-code');
  const served = MODELS.map((m) => providers.get(m));
  assert.ok(served.every((p) => p === served[0]), 'one provider for every teammate');
  assert.equal(served[0].name, 'claude-code');

  const texts = [];
  const reply = await served[0].run({ model: MODELS[0], system: 'You are Ada.', context: 'Memory.', messages: [{ role: 'user', content: 'Draft ST-311' }], onText: (t) => texts.push(t) });
  assert.match(reply.text, /^Fake Claude Code \(claude-sonnet-5-5\) read: Draft ST-311 \[with a system prompt\]/);
  assert.equal(texts.join(''), reply.text);
  assert.equal(reply.stopReason, 'end_turn');
  assert.deepEqual(reply.toolCalls, []);
  assert.equal(reply.usage.outputTokens, 9);
  await served[0].run({ model: MODELS[1], system: 's', messages: [{ role: 'user', content: 'again' }] });
  assert.equal(asked, 1, 'the AI service\'s provider is asked for once, then kept');
});

test('claude-code with no host AI service uses the AI module\'s own provider; it is refused in production', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'claude-code-'));
  const logFile = path.join(dir, 'calls.jsonl');
  try {
    const providers = createProviders({ mode: 'claude-code', env: { NODE_ENV: 'development', CLAUDE_CODE_COMMAND: FAKE, FAKE_CLAUDE_LOG: logFile, PATH: process.env.PATH } });
    const reply = await providers.get(MODELS[2]).run({ model: MODELS[2], system: 'Bo', messages: [{ role: 'user', content: 'Hello' }], tools: [{ name: 'Read', description: 'r', input_schema: { type: 'object' } }] });
    assert.match(reply.text, /\(gpt-6-astra\) read: Hello/);
    const [call] = (await fs.readFile(logFile, 'utf8')).trim().split('\n').map((l) => JSON.parse(l));
    assert.deepEqual(call.args.slice(0, 7), ['-p', '--output-format', 'json', '--tools', '', '--no-session-persistence', '--strict-mcp-config']);
    assert.match(call.args[call.args.indexOf('--system-prompt') + 1], /Tools are not available in this setup/);
    assert.equal(call.prompt, 'Hello');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
  assert.throws(() => createProviders({ mode: 'claude-code', env: { NODE_ENV: 'production' } }), /development only/);
});
