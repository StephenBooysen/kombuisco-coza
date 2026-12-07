#!/usr/bin/env node
// A stand-in for the `claude` command (Claude Code) in print mode, for tests: it reads the prompt on stdin and answers
// with the JSON Claude Code prints for `claude -p --output-format json`. Its answer names the model it was asked for
// and repeats the start of the prompt, and FAKE_CLAUDE_LOG (a file) records each call's arguments and prompt. It never
// calls a model.
import fs from 'node:fs';

const args = process.argv.slice(2);
const model = args.includes('--model') ? args[args.indexOf('--model') + 1] : 'claude-sonnet-5-5';
const system = args.includes('--system-prompt') ? args[args.indexOf('--system-prompt') + 1] : '';
let prompt = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { prompt += c; });
process.stdin.on('end', () => {
  if (process.env.FAKE_CLAUDE_LOG) fs.appendFileSync(process.env.FAKE_CLAUDE_LOG, `${JSON.stringify({ args, prompt, cwd: process.cwd() })}\n`);
  process.stdout.write(JSON.stringify({
    type: 'result', subtype: 'success', is_error: false, stop_reason: 'end_turn',
    result: `Fake Claude Code (${model}) read: ${prompt.slice(0, 60)}${system ? ' [with a system prompt]' : ''}`,
    usage: { input_tokens: prompt.length, output_tokens: 9, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
    modelUsage: { [model]: { inputTokens: prompt.length, outputTokens: 9 } }, total_cost_usd: 0,
  }));
});
