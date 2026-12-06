// Kraal's factory core (K02): the files store, the in-memory index, the watcher, agent runs and the /v1 API over one
// factory folder. createKraal() starts them in order: seed an empty folder, read where the event log ends, build the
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
import { seedKraal } from './seed.js';
import { createIdentity } from './identity/index.js';

/**
 * @param {object} o
 * @param {string} o.root                   the factory folder (config.kraalDir)
 * @param {{ iso(): string }} o.clock        business time
 * @param {Function} o.auth                  who is calling (see server.js)
 * @param {boolean} [o.sampleData=true]      seed the Acme sample product into an empty folder
 * @param {boolean} [o.watch=true]           watch the folder for changes made outside the API
 * @param {object} [o.lockOptions]           lock timeout and stale age (tests)
 * @param {string} [o.tokenSecret]           KRAAL_TOKEN_SECRET: signs factory tokens (K03)
 * @param {object} [o.env]                   where secret values are read by name (process.env)
 * @param {Function} [o.fetch]               the network, for the identity providers
 * @param {() => number} [o.now]             real time in ms (token lifetimes)
 * @param {Function} [o.personByEmail]       the host's people, by email: { id, name, email, active }
 * @param {Function} [o.verifyLocal]         local sign-in (D4): (email, password) => person or null
 * @param {string[]} [o.admins]              people made Admin in access.yaml when an empty folder is seeded blank
 */
export async function createKraal({
  root, clock, auth, log = console, audit, sampleData = true, watch = true, resume = true, lockOptions,
  tokenSecret, env, fetch: fetchFn, now, personByEmail, verifyLocal, admins = [],
} = {}) {
  await fs.mkdir(root, { recursive: true });
  const locks = createLocks(root, lockOptions);
  const eventLog = createEventLog({ root, clock, locks });
  const index = createIndex({ root });
  const store = createStore({
    root, clock, locks, eventLog,
    onChange: (record, rel) => (record ? index.upsert(record) : index.remove(rel)),
  });
  const seeded = (await fs.readdir(root)).length ? [] : await seedKraal(store, { content: sampleData, now: clock.iso(), admins });
  await eventLog.init();
  await index.build();
  const ids = createIds({ root, locks, index });
  const runs = createRuns({ store, index, ids, clock, log });
  const watcher = watch ? createWatcher({ root, store, index, log }) : null;
  await watcher?.ready;
  const identity = createIdentity({ root, index, locks, secret: tokenSecret, env, fetch: fetchFn, now, personByEmail, verifyLocal, audit, log });
  const handler = createHandler({ store, index, ids, runs, clock, identity, auth, log, audit });
  const resumed = resume ? await runs.resumeAll() : [];
  if (resumed.length) log.info?.(`kraal: resumed ${resumed.length} run(s) left open: ${resumed.join(', ')}`);

  return {
    root,
    store,
    index,
    ids,
    runs,
    watcher,
    identity,
    seeded,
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
