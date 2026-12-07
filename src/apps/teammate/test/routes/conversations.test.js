// CHG-008: the profile's chat. Each message is a task on a conversation thread; the person who started a conversation
// lists it and reads it back turn by turn, the teammate sees the earlier turns, and nobody else can read it.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApp, ensureCoreUser } from '../helpers.js';

let app;
before(async () => { app = await startApp(); });
after(() => app.close());

test('two messages make one conversation, listed and read back with what served each answer', async () => {
  const first = await app.send('POST', '/api/v1/teammates/ada-quill/tasks', { task: 'What do you know about same-day delivery slots?' });
  assert.equal(first.status, 200, JSON.stringify(first.body));
  const thread = first.body.thread;
  assert.match(thread, /^thr_/);
  const second = await app.send('POST', '/api/v1/teammates/ada-quill/tasks', { task: 'And who asked for them?', thread });
  assert.equal(second.status, 200);
  assert.equal(second.body.thread, thread);

  const list = await app.get('/api/v1/teammates/ada-quill/conversations');
  assert.equal(list.status, 200);
  const mine = list.body.conversations.find((c) => c.id === thread);
  assert.deepEqual([mine.title, mine.turns], ['What do you know about same-day delivery slots?', 2]);

  const read = await app.get(`/api/v1/teammates/ada-quill/conversations/${thread}`);
  assert.equal(read.status, 200);
  assert.deepEqual(read.body.turns.map((t) => t.request), ['What do you know about same-day delivery slots?', 'And who asked for them?']);
  for (const turn of read.body.turns) {
    assert.equal(turn.status, 'succeeded');
    assert.ok(turn.response.length > 0);
    assert.equal(turn.provider, 'mock');
  }
});

test('another person neither lists nor reads my conversation; a bad id is a 400', async () => {
  const { body } = await app.send('POST', '/api/v1/teammates/ada-quill/tasks', { task: 'A private question' });
  await ensureCoreUser(app.coreAuth, { email: 'lerato@example.com', fullName: 'Lerato', password: 'Correct-Horse-Battery-9', role: 'manager' });
  const own = { ...app.session };
  await app.signIn('lerato@example.com', 'Correct-Horse-Battery-9');
  try {
    const list = await app.get('/api/v1/teammates/ada-quill/conversations');
    assert.equal(list.body.conversations.some((c) => c.id === body.thread), false);
    const read = await app.get(`/api/v1/teammates/ada-quill/conversations/${body.thread}`);
    assert.equal(read.status, 404);
    assert.equal((await app.get('/api/v1/teammates/ada-quill/conversations/nope')).status, 400);
  } finally {
    Object.assign(app.session, own);
  }
});
