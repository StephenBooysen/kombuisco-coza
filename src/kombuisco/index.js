// Kombuis's factory core (K02): the files store, the in-memory index, the watcher, agent runs and the /v1 API over one
// factory folder. createKombuisCo() starts them in order: seed an empty folder, read where the event log ends, build the
// index, watch the folder, then resume the runs a crash or a restart left open.
import fs from 'node:fs/promises';
import { createLocks } from './store/lock.js';
import { createEventLog } from './store/events.js';
import { createStore } from './store/store.js';
import { createIndex } from './index/record-index.js';
import { createWatcher } from './index/watcher.js';
import { createIds } from './ids.js';
import { createRuns } from './runs.js';
import { createHandler } from './server.js';
import { seedKombuisCo } from './seed.js';
import { createIdentity } from './identity/index.js';

/**
 * @param {object} o
 * @param {string} o.root                   the factory folder (config.kombuiscoDir)
 * @param {{ iso(): string }} o.clock        business time
 * @param {Function} o.auth                  who is calling (see server.js)
 * @param {Function} [o.story]               tests only: a sample story written into an empty folder (test/fixtures)
 * @param {boolean} [o.watch=true]           watch the folder for changes made outside the API
 * @param {object} [o.lockOptions]           lock timeout and stale age (tests)
 * @param {string} [o.tokenSecret]           KOMBUISCO_TOKEN_SECRET: signs factory tokens (K03)
 * @param {object} [o.env]                   where secret values are read by name (process.env)
 * @param {Function} [o.fetch]               the network, for the identity providers
 * @param {() => number} [o.now]             real time in ms (token lifetimes)
 * @param {Function} [o.personByEmail]       the host's people, by email: { id, name, email, active }
 * @param {Function} [o.verifyLocal]         local sign-in (D4): (email, password) => person or null
 * @param {string[]} [o.admins]              people made Admin in access.yaml when the factory has no Admin (BUG-006)
 * @param {Function} [o.searchPeople]        the host's people matching words (K08 search): [{ id, name, workRole }]
 */
export async function createKombuisCo({
  root, clock, auth, log = console, audit, story = null, watch = true, resume = true, lockOptions,
  tokenSecret, env, fetch: fetchFn, now, personByEmail, verifyLocal, admins = [], searchPeople = null,
} = {}) {
  await fs.mkdir(root, { recursive: true });
  const locks = createLocks(root, lockOptions);
  const eventLog = createEventLog({ root, clock, locks });
  const index = createIndex({ root });
  const store = createStore({
    root, clock, locks, eventLog,
    onChange: (record, rel) => (record ? index.upsert(record) : index.remove(rel)),
  });
  const seeded = (await fs.readdir(root)).length ? [] : await seedKombuisCo(store, { story, now: clock.iso(), admins });
  await eventLog.init();
  await index.build();
  const ids = createIds({ root, locks, index });
  const runs = createRuns({ store, index, ids, clock, log });
  const watcher = watch ? createWatcher({ root, store, index, log }) : null;
  await watcher?.ready;
  const identity = createIdentity({ root, index, locks, secret: tokenSecret, env, fetch: fetchFn, now, personByEmail, verifyLocal, audit, log });
  const handler = createHandler({ store, index, ids, runs, clock, identity, auth, log, audit, searchPeople });
  const resumed = resume ? await runs.resumeAll() : [];
  if (resumed.length) log.info?.(`kombuisco: resumed ${resumed.length} run(s) left open: ${resumed.join(', ')}`);

  /**
   * BUG-006: a factory with no Admin makes `candidates` (the host's active Owners) its Admins, or nobody could change
   * access.yaml through the API. A factory made before anyone signed in had none. Does nothing once anyone is an Admin,
   * by person or by group; never takes a role away. Returns the people it made Admin.
   */
  async function ensureAdmins(candidates = []) {
    const wanted = [...new Set((candidates ?? []).filter((id) => typeof id === 'string' && id))];
    if (!wanted.length) return [];
    const access = await store.read('settings/access.yaml');
    if (!access) return [];
    const people = access.data.people && typeof access.data.people === 'object' ? access.data.people : {};
    const groups = access.data.groups && typeof access.data.groups === 'object' ? access.data.groups : {};
    const hasAdmin = [...Object.values(people), ...Object.values(groups)].some((roles) => Array.isArray(roles) && roles.includes('Admin'));
    if (hasAdmin) return [];
    const next = { ...people };
    for (const id of wanted) next[id] = [...new Set([...(Array.isArray(next[id]) ? next[id] : []), 'Admin'])];
    await store.update('settings/access.yaml', (current) => ({ data: { ...current.data, people: next } }), {
      ifMatch: access.revision, actor: 'kombuisco', source: 'system', detail: { reason: 'first-admins', admins: wanted },
    });
    log.info?.(`kombuisco: made ${wanted.join(', ')} the factory's Admin${wanted.length === 1 ? '' : 's'}: it had none (BUG-006)`);
    return wanted;
  }
  await ensureAdmins(admins);

  return {
    root,
    store,
    index,
    ids,
    runs,
    watcher,
    identity,
    seeded,
    ensureAdmins,
    handle: handler.handle,
    router: handler.router,
    stream: handler.stream,
    async close() {
      handler.stream.closeAll();
      await watcher?.close();
      await runs.settled();
    },
  };
}
