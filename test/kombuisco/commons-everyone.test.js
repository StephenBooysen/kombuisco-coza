// CHG-020: the Commons is open to everyone. A person with no role in the factory's access.yaml reads the channels they
// may see and posts in them, signs in for it, and gets only the Commons' events; everything else still needs a role.
// BUG-006: a factory made before anyone signed in had no Admin; the host's Owners become its Admins while it has none.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startKombuisCo, openStream } from './helpers.js';
import { permissionsFor } from '../../src/kombuisco/identity/roles.js';

test('CHG-020: every person has the commons permission, with or without a role; a teammate or service through read', () => {
  assert.deepEqual([...permissionsFor([], 'person')], ['commons']);
  assert.deepEqual([...permissionsFor(['Approver'], 'person')], ['read', 'approve', 'commons']);
  assert.deepEqual([...permissionsFor(['Engineer'], 'teammate')], ['read', 'write', 'commons']);
  assert.deepEqual([...permissionsFor([], 'teammate')], []);
});

test('CHG-020: a person with no role reads and posts in the Commons, and is refused everything else', async () => {
  const k = await startKombuisCo({ watch: false });
  try {
    const channels = await k.request('/v1/commons/channels', { as: 'nobody' });
    assert.equal(channels.status, 200);
    assert.ok(channels.body.items.some((c) => c.id === 'epic-EP-031'), 'the epic\'s channel is there');
    assert.ok(!channels.body.items.some((c) => c.data?.restricted), 'restricted channels stay closed');
    assert.equal((await k.request('/v1/commons/channels/epic-EP-031/posts', { as: 'nobody' })).status, 200);
    assert.equal((await k.request('/v1/teammates', { as: 'nobody' })).status, 200, 'who the teammates are');
    const posted = await k.request('/v1/commons/channels/epic-EP-031/posts', { method: 'POST', as: 'nobody', json: { kind: 'question', body: 'Hello from someone with no role.' } });
    assert.equal(posted.status, 201);
    assert.equal(posted.body.author, 'nobody');
    // Everything else needs a role.
    assert.equal((await k.request('/v1/work-items/EP-031', { as: 'nobody' })).status, 403);
    assert.equal((await k.request('/v1/commons/channels', { method: 'POST', as: 'nobody', json: { kind: 'studio', studio: 'design' } })).status, 403, 'making a channel needs write');
  } finally {
    await k.stop();
  }
});

test('CHG-020: without read, the event stream carries only the Commons\' events', async () => {
  const k = await startKombuisCo({ watch: false });
  try {
    const stream = await openStream(k.base, '/v1/events', { as: 'nobody' });
    try {
      // A record changes (not the Commons), then a post: only the post reaches someone without read.
      const epic = await k.request('/v1/work-items/ST-312');
      const changed = await k.request('/v1/work-items/ST-312', { method: 'PATCH', headers: { 'if-match': epic.headers.get('etag'), 'content-type': 'application/merge-patch+json' }, json: { points: 5 } });
      assert.equal(changed.status, 200);
      await k.request('/v1/commons/channels/epic-EP-031/posts', { method: 'POST', json: { kind: 'advice', body: 'For everyone.' } });
      const events = await stream.next(1, 3000);
      assert.equal(events.length, 1);
      assert.equal(events[0].data.channel, 'epic-EP-031');
      assert.ok(stream.events.every((e) => e.data.channel), 'no record event without read');
    } finally {
      stream.close();
    }
  } finally {
    await k.stop();
  }
});

test('BUG-006: a factory with no Admin makes the Owners its Admins, once, and never takes a role away', async () => {
  const k = await startKombuisCo({ story: false, watch: false });
  try {
    assert.deepEqual((await k.kombuisco.store.read('settings/access.yaml')).data.people, {}, 'made before anyone signed in');
    assert.deepEqual(await k.kombuisco.ensureAdmins([]), [], 'no Owner yet: nothing to do');
    assert.deepEqual(await k.kombuisco.ensureAdmins(['admin']), ['admin']);
    assert.deepEqual((await k.kombuisco.store.read('settings/access.yaml')).data.people, { admin: ['Admin'] });
    assert.deepEqual(await k.kombuisco.ensureAdmins(['admin', 'someone-else']), [], 'it has an Admin now');
    // And the new Admin may change access.yaml through the API.
    const access = await k.kombuisco.store.read('settings/access.yaml');
    assert.ok(k.kombuisco.identity.rolesOfPerson({ id: 'admin' }).includes('Admin'));
    assert.equal(access.revision, 2);
  } finally {
    await k.stop();
  }
  // A restart with the Owners does the same for a factory that still has no Admin.
  const again = await startKombuisCo({ story: false, watch: false, admins: ['owner-1'] });
  try {
    assert.deepEqual((await again.kombuisco.store.read('settings/access.yaml')).data.people, { 'owner-1': ['Admin'] });
  } finally {
    await again.stop();
  }
});
