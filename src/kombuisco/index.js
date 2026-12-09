// Kombuis's factory core (K02): the files store, the in-memory index, the watcher, agent runs and the /v1 API over one
// factory folder. createKombuisCo() starts them in order: seed an empty folder, read where the event log ends, build the
// index, watch the folder, then resume the runs a crash or a restart left open.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createLocks } from './store/lock.js';
import { createLayout, PRODUCT_PARTS } from './store/layout.js';
import { decode } from './store/store.js';
import { productPath } from './portfolio/routes.js';
import { registerDrafting } from './portfolio/drafting.js';
import { importCatalogue } from './portfolio/import-catalogue.js';
import { portfolioSummaries } from './portfolio/summaries.js';
import { DEFAULTS } from './portfolio/rules.js';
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
 * @param {{ product?: string }} [o.areas]   K09: the Product folder whose portfolio-layer parts the core keeps
 *                                           (store/layout.js); by default `<root>/product`
 * @param {Function} [o.teammateTask]        K09: runs a teammate's task through the host's teammates service (drafting.js)
 */
export async function createKombuisCo({
  root, clock, auth, log = console, audit, story = null, watch = true, resume = true, lockOptions,
  tokenSecret, env, fetch: fetchFn, now, personByEmail, verifyLocal, admins = [], searchPeople = null,
  areas = {}, teammateTask = null,
} = {}) {
  await fs.mkdir(root, { recursive: true });
  // A new factory folder is seeded: decided before anything is made in it (an area's default place is in it).
  const isNew = (await fs.readdir(root)).length === 0;
  const layout = createLayout(root, { product: { dir: areas.product, parts: PRODUCT_PARTS } });
  // Only an area's folder itself: its parts are made as records are written, so a new Product folder stays empty for
  // the Product app's own first start.
  for (const a of layout.areas) await fs.mkdir(a.dir, { recursive: true });
  const locks = createLocks(layout, lockOptions);
  const eventLog = createEventLog({ root, clock, locks });
  const index = createIndex({ root: layout });
  const store = createStore({
    root: layout, clock, locks, eventLog,
    onChange: (record, rel) => (record ? index.upsert(record) : index.remove(rel)),
  });
  const seeded = isNew ? await seedKombuisCo(store, { story, now: clock.iso(), admins }) : [];
  await eventLog.init();
  await index.build();
  const ids = createIds({ root: layout, locks, index });
  const runs = createRuns({ store, index, ids, clock, log });
  registerDrafting(runs, { store, index, ids, clock, teammateTask });
  const movedProducts = await moveProductsToRegister({ root, store, index, log });
  const watcher = watch ? createWatcher({ root: layout, store, index, log }) : null;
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
    layout,
    movedProducts,
    /** K09: the Product app's catalogue, once, into the portfolio layer (import-catalogue.js). */
    importCatalogue: (options = {}) => importCatalogue({ store, index, ids, clock, layout, log, ...options }),
    /** K09: the portfolios for the frame's switcher (R4.3): each with its products, value streams, goals and epics. */
    portfolios: () => portfolioSummaries(index),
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

/**
 * K09: a product record moves from K02's `products/<id>/product.md` (in the factory folder) to the products register,
 * `product/products/<id>.md` (the Product folder). Its work stays where it is. The old file is renamed
 * `product.md.moved` first, so a crash in between moves it at the next start and nothing is read twice. Returns the ids.
 */
async function moveProductsToRegister({ root, store, index, log }) {
  const dir = path.join(root, 'products');
  const names = await fs.readdir(dir).catch(() => []);
  const moved = [];
  for (const name of names) {
    for (const file of ['product.md', 'product.md.moved']) {
      const full = path.join(dir, name, file);
      const text = await fs.readFile(full, 'utf8').catch(() => null);
      if (text == null) continue;
      let record;
      try {
        record = decode(`products/${name}/product.md`, text);
      } catch {
        continue;
      }
      if (record.type !== 'product' || !record.id) continue;
      if (file === 'product.md') {
        await fs.rename(full, `${full}.moved`);
        index.remove(`products/${name}/product.md`);
      }
      if ((await store.readText(productPath(record.id))) != null) continue;
      const { revision: _revision, ...data } = record.data;
      await store.create(productPath(record.id), { ...DEFAULTS.product, gates: {}, teammates: [], ...data }, record.body ?? '', {
        actor: 'kombuisco', source: 'system', event: 'product.moved_to_register', detail: { from: `products/${name}/product.md` },
      });
      moved.push(record.id);
    }
  }
  if (moved.length) log.info?.(`kombuisco: moved ${moved.length} product record(s) into the products register (K09): ${moved.join(', ')}`);
  return moved;
}
