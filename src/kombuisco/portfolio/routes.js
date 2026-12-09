// The portfolio layer's /v1 routes (K09): the products register, strategic themes, value streams, portfolios, goals
// and initiatives (with the Strategy roll-up), and portfolio epics with lean portfolio management. The records live in
// the Product folder's parts (`product/…`, store/layout.js), through the same store, index and event log as every
// other record. Every route here is in openapi.yaml.
//
// Links are stored once: a product names its portfolio, a value stream its portfolio and the products of each step, a
// strategic theme the portfolios that support it. A portfolio's products, value streams and themes are worked out
// from those when it is read.
import { Problem } from '../api/problem.js';
import { readJson, ifMatchOf, etag } from '../api/http.js';
import { represent, summarize, fieldsOf } from '../api/records.js';
import { invalid, staleRevision } from '../store/errors.js';
import { settingsId } from '../store/identity.js';
import { slug } from '../store/paths.js';
import { naturalCompare } from '../index/record-index.js';
import {
  PRODUCT_STAGES, MODELS, INTEGRATIONS, THEME_STATUSES, EPIC_STAGES, HYPOTHESIS_FIELDS, SIZES, DEFAULTS,
  isProductKey, keyFrom, wsjfOf, wsjfProblems, moveProblems, wipProblem, isGated, gateProblems, gatesComplete,
  keyResultProgress, goalProgress, measureProblems, restoreDaysLeft,
} from './rules.js';

const NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;
/** Where each record type lives, and its id prefix (products are named by their id: `product/products/<id>.md`). */
export const PORTFOLIO_TYPES = Object.freeze({
  theme: { folder: 'product/themes', prefix: 'TH' },
  'value-stream': { folder: 'product/value-streams', prefix: 'VS' },
  portfolio: { folder: 'product/portfolios', prefix: 'PF' },
  goal: { folder: 'product/goals', prefix: 'GOAL' },
  initiative: { folder: 'product/initiatives', prefix: 'INIT' },
  'portfolio-epic': { folder: 'product/portfolio-epics', prefix: 'PEPIC' },
});
export const productPath = (id) => `product/products/${id}.md`;

/** The product's state for a write to one of its records: a retired product's records are read-only (R5.4). */
export function writableProduct(index, id) {
  const p = index.get(String(id ?? ''));
  if (p?.type === 'product' && p.data.stage === 'retired') {
    throw new Problem('product-retired', `${p.data.title ?? p.id} is retired: its records are read-only. Restore it within ${DEFAULTS.restore_days} days of retiring to change them again.`);
  }
  return p;
}

export function registerPortfolioRoutes(router, { store, index, ids, clock, runs, audit = () => {}, helpers }) {
  const { page, listOf, entryOf, readOne, patchOne, requireText, oneOf, stampNew, stamp, by, created, approversOf } = helpers;

  const setting = (name) => index.get(settingsId(`product.${name}`))?.data ?? {};
  const productDefaults = () => ({ ...DEFAULTS.product, ...(setting('products').defaults ?? {}) });
  const restoreDays = () => Number(setting('products').restore_days) > 0 ? Number(setting('products').restore_days) : DEFAULTS.restore_days;
  const defaultWip = () => Number(setting('portfolios').wip_limit) > 0 ? Number(setting('portfolios').wip_limit) : DEFAULTS.wip_limit;
  const decisionHours = () => Number(setting('portfolios').decision_target_hours) > 0 ? Number(setting('portfolios').decision_target_hours) : DEFAULTS.decision_target_hours;

  const all = (type, where) => index.list({ types: [type], ...(where ? { where } : {}) });
  const ofType = (id, type) => {
    const e = index.get(String(id ?? ''));
    return e && e.type === type ? e : null;
  };
  const isPerson = (id) => index.get(id)?.type !== 'teammate';
  const isApprover = (id) => {
    const people = index.get(settingsId('access'))?.data?.people ?? {};
    return Array.isArray(people[id]) && people[id].includes('Approver');
  };
  const titleOf = (e) => e?.data?.title ?? e?.id;
  const fail = (problems) => {
    if (problems.length) throw invalid(problems[0].message, { field: problems[0].field });
  };
  const listField = (value, field) => {
    if (value == null) return;
    if (!Array.isArray(value) || value.some((v) => typeof v !== 'string' || !v)) throw invalid(`${field} is a list of ids.`, { field });
  };
  const textList = (value, field) => {
    if (value == null) return;
    if (!Array.isArray(value) || value.some((v) => typeof v !== 'string')) throw invalid(`${field} is a list of lines of text.`, { field });
  };
  const amount = (value, field) => {
    if (value != null && !(Number.isFinite(Number(value)) && Number(value) >= 0)) throw invalid(`${field} is an amount of zero or more.`, { field });
  };
  const personField = (value, field) => {
    if (value == null || value === '') return;
    if (typeof value !== 'string') throw invalid(`${field} names a person.`, { field });
    if (!isPerson(value)) throw invalid(`${field} names ${value}, a teammate: it must be a person.`, { field });
  };
  /** Checks the If-Match against the record now, before a change that writes other records first. */
  const checkRevision = (record, ifMatch) => {
    if (ifMatch === undefined || ifMatch === null || ifMatch === '') throw new Problem('revision-required', 'Send the revision you read in If-Match, so a newer change is never overwritten.');
    if (String(record.revision) !== String(ifMatch)) throw staleRevision(record, ifMatch);
  };
  /** A follow-up the system makes to another record: it reads the revision it changes, so If-Match still holds. */
  async function follow(rel, change, actor, opts = {}) {
    for (let attempt = 1; ; attempt++) {
      const now = await store.read(rel);
      if (!now) return null;
      try {
        return await store.update(rel, (cur) => change(cur), { ifMatch: String(now.revision), ...by(actor), source: 'api', ...opts });
      } catch (err) {
        if (err.status !== 409 || attempt >= 3) throw err;
      }
    }
  }
  const ok = (record, extra = {}) => ({ status: 200, body: { ...represent(record), ...extra }, headers: { ETag: etag(record.revision) } });

  // ---------- what a record links to, worked out when it is read ----------

  const streamsOfProduct = (id) => all('value-stream', (e) => (e.data.steps ?? []).some((s) => (s.products ?? []).includes(id))).map((e) => e.id);
  function portfolioLinks(id) {
    return {
      products: all('product', (e) => e.data.portfolio === id).map((e) => e.id),
      value_streams: all('value-stream', (e) => e.data.portfolio === id).map((e) => e.id),
      themes: all('theme', (e) => (e.data.supports ?? []).includes(id)).map((e) => e.id),
      implementing: all('portfolio-epic', (e) => e.data.portfolio === id && e.data.stage === 'implementing').length,
      epics: all('portfolio-epic', (e) => e.data.portfolio === id).length,
      wip_limit_in_force: Number(index.get(id)?.data?.wip_limit) > 0 ? Number(index.get(id).data.wip_limit) : defaultWip(),
    };
  }

  /** An initiative's progress, from its epics (R1.3): their stories done of all, or the epics done when none has stories. */
  function initiativeProgress(epicIds = []) {
    const stories = index.list({ types: ['story'], where: (e) => epicIds.includes(e.data.epic) });
    if (stories.length) {
      const done = stories.filter((s) => s.data.status === 'done').length;
      return { done, total: stories.length, of: 'stories', percent: Math.round((done / stories.length) * 100) };
    }
    const epics = epicIds.map((id) => index.get(id)).filter(Boolean);
    const done = epics.filter((e) => e.data.status === 'done').length;
    return { done, total: epics.length, of: 'epics', percent: epics.length ? Math.round((done / epics.length) * 100) : null };
  }
  const withKrProgress = (krs = []) => krs.map((kr) => ({ ...kr, progress: keyResultProgress(kr) }));
  function goalView(entry) {
    const initiatives = all('initiative', (e) => e.data.goal === entry.id);
    const epicIds = [...new Set([
      ...initiatives.flatMap((i) => i.data.epics ?? []),
      ...index.list({ types: ['epic'], where: (e) => e.data.goal === entry.id }).map((e) => e.id),
    ])];
    return {
      key_results: withKrProgress(entry.data.key_results),
      progress: goalProgress(entry.data),
      initiatives: initiatives.map((i) => ({ id: i.id, title: titleOf(i), owner: i.data.owner ?? null, epics: i.data.epics ?? [], progress: initiativeProgress(i.data.epics ?? []) })),
      epics: epicIds.map((id) => ({ id, title: titleOf(index.get(id)), status: index.get(id)?.data?.status ?? null })),
    };
  }

  // ---------- the products register (R5) ----------

  function checkProduct(data, current = null) {
    oneOf(data.stage, PRODUCT_STAGES, 'stage');
    if (data.stage === 'retired' && current?.stage !== 'retired') throw invalid('A product is retired with POST /products/{id}/retire, so it can be restored for 30 days.', { field: 'stage' });
    oneOf(data.default_model, MODELS, 'default_model');
    amount(data.budget_year, 'budget_year');
    amount(data.spend_cap_day, 'spend_cap_day');
    personField(data.owner, 'owner');
    if (data.key != null && !isProductKey(data.key)) throw invalid('key is 2 to 10 capital letters and digits, starting with a letter (it prefixes records and branches).', { field: 'key' });
    if (data.key != null && all('product', (e) => e.id !== data.id && e.data.key === data.key).length) throw invalid(`Another product already has the key ${data.key}.`, { field: 'key' });
    if (data.portfolio != null && !ofType(data.portfolio, 'portfolio')) throw invalid(`portfolio must name a portfolio (there is no ${data.portfolio}).`, { field: 'portfolio' });
    fail(gateProblems(data.gates, { isPerson, isApprover }));
    if (data.stage && !['discovery', 'retired'].includes(data.stage) && !gatesComplete(data.gates)) {
      throw invalid('A product leaves Discovery only when every gate (product package, design package, build package, go-live) names an approver (R5.2).', { field: 'gates' });
    }
    listField(data.teammates, 'teammates');
    const notTeammates = (data.teammates ?? []).filter((t) => index.get(t)?.type !== 'teammate');
    if (notTeammates.length) throw invalid(`teammates names ${notTeammates.join(', ')}, which ${notTeammates.length === 1 ? 'is not a teammate' : 'are not teammates'}.`, { field: 'teammates' });
    if (data.integrations != null) {
      if (typeof data.integrations !== 'object' || Array.isArray(data.integrations)) throw invalid(`integrations is an object keyed by system: ${INTEGRATIONS.join(', ')}.`, { field: 'integrations' });
      const unknown = Object.keys(data.integrations).filter((k) => !INTEGRATIONS.includes(k));
      if (unknown.length) throw invalid(`integrations names ${unknown.join(', ')}: the systems are ${INTEGRATIONS.join(', ')}.`, { field: 'integrations' });
    }
    if (data.environments != null && (!Array.isArray(data.environments) || data.environments.some((e) => !e || typeof e !== 'object' || !String(e.name ?? '').trim()))) {
      throw invalid('environments is a list of { name, url, version }.', { field: 'environments' });
    }
  }
  const productView = (entry) => ({ value_streams: streamsOfProduct(entry.id) });

  router.add('GET', '/products', async ({ query }) => {
    const portfolio = query.get('portfolio');
    const stage = query.get('stage');
    if (stage) oneOf(stage, PRODUCT_STAGES, 'stage');
    const entries = listOf(query, { types: ['product'], status: query.get('status') || null, where: (portfolio || stage) ? (e) => (!portfolio || e.data.portfolio === portfolio) && (!stage || e.data.stage === stage) : null });
    return page(query, entries, (e) => ({ ...summarize(e), ...productView(e) }));
  }, { permission: 'read' });
  router.add('POST', '/products', async ({ req, actor }) => {
    const input = await readJson(req);
    const title = requireText(input, 'title');
    const id = input.id ?? slug(title, 32);
    if (!NAME.test(id)) throw invalid('id must be lower case letters, digits and dashes.', { field: 'id' });
    if (index.get(id)) throw new Problem('already-exists', `There is already a record ${id}.`);
    const taken = new Set(all('product').map((e) => e.data.key).filter(Boolean));
    const data = {
      id, type: 'product', title, key: input.key ?? keyFrom(title, taken), ...productDefaults(),
      ...fieldsOf(input, ['title', 'retired', 'restored']), gates: input.gates ?? {}, teammates: input.teammates ?? [], ...stampNew(actor),
    };
    checkProduct(data);
    const record = await store.create(productPath(id), data, input.body ?? '', by(actor));
    return created(record, `/v1/products/${id}`);
  }, { permission: 'write' });
  router.add('GET', '/products/{id}', async ({ req, params }) => {
    const entry = entryOf(params.id, ['product'], 'product');
    const out = await readOne(req, entry);
    if (out.body && typeof out.body === 'object') out.body = { ...out.body, ...productView(entry), ...(entry.data.retired ? { restore_days_left: restoreDaysLeft(entry.data.retired.at, clock.iso(), restoreDays()) } : {}) };
    return out;
  }, { permission: 'read' });
  router.add('PATCH', '/products/{id}', async ({ req, params, actor }) => {
    const entry = entryOf(params.id, ['product'], 'product');
    writableProduct(index, entry.id);
    // A merge patch replaces a gate's list whole (RFC 7396), so `gates: { go-live: [] }` empties it and is refused.
    return patchOne({
      req, actor, entry,
      locked: {
        portfolio: 'A product moves with POST /products/{id}/move: its value-stream links are removed with the move.',
        key: 'key cannot be changed: records and branches use it.',
        retired: 'retired is set by POST /products/{id}/retire.',
      },
      check: (data, current) => checkProduct({ ...data, id: entry.id }, current.data),
    });
  }, { permission: 'write' });

  /** R5.4: move to another portfolio. Its value-stream links go: a stream belongs to one portfolio (R3.1). */
  router.add('POST', '/products/{id}/move', async ({ req, params, actor }) => {
    const entry = entryOf(params.id, ['product'], 'product');
    writableProduct(index, entry.id);
    const input = await readJson(req);
    const to = ofType(input.portfolio, 'portfolio');
    if (!to) throw invalid(`portfolio must name the portfolio to move to${input.portfolio ? ` (there is no ${input.portfolio})` : ''}.`, { field: 'portfolio' });
    if (entry.data.portfolio === to.id) throw invalid(`${titleOf(entry)} is already in ${titleOf(to)}.`, { field: 'portfolio' });
    const current = await store.read(entry.path);
    checkRevision(current, ifMatchOf(req));
    const record = await store.update(entry.path, (cur) => ({ data: { ...cur.data, portfolio: to.id, ...stamp(actor) } }), {
      ifMatch: ifMatchOf(req), ...by(actor), source: 'api', event: 'product.moved', detail: { from: entry.data.portfolio ?? null, to: to.id },
    });
    const unlinked = [];
    for (const vs of all('value-stream', (e) => e.data.portfolio !== to.id && (e.data.steps ?? []).some((s) => (s.products ?? []).includes(entry.id)))) {
      await follow(vs.path, (cur) => ({ data: { ...cur.data, steps: (cur.data.steps ?? []).map((s) => ({ ...s, products: (s.products ?? []).filter((p) => p !== entry.id) })), ...stamp(actor) } }), actor);
      unlinked.push(vs.id);
    }
    return ok(record, { unlinked_value_streams: unlinked });
  }, { permission: 'write' });

  /** R5.4: retire. Records become read-only and teammates are unassigned; it can be restored for 30 days. */
  router.add('POST', '/products/{id}/retire', async ({ req, params, actor }) => {
    const entry = entryOf(params.id, ['product'], 'product');
    if (entry.data.stage === 'retired') throw invalid(`${titleOf(entry)} is already retired.`, { field: 'stage' });
    const input = await readJson(req);
    if (String(input.confirm ?? '').trim() !== String(entry.data.title ?? entry.id)) throw invalid(`Type the product's name, ${entry.data.title ?? entry.id}, in confirm to retire it.`, { field: 'confirm' });
    const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
    const record = await store.update(entry.path, (cur) => ({
      data: {
        ...cur.data, stage: 'retired', teammates: [],
        retired: { at: clock.iso(), by: actor.id, reason: reason || undefined, previous_stage: cur.data.stage ?? 'discovery', teammates: cur.data.teammates ?? [] },
        ...stamp(actor),
      },
    }), { ifMatch: ifMatchOf(req), ...by(actor), source: 'api', event: 'product.retired', detail: { reason: reason || undefined } });
    return ok(record, { restore_days_left: restoreDays() });
  }, { permission: 'write' });
  router.add('POST', '/products/{id}/restore', async ({ req, params, actor }) => {
    const entry = entryOf(params.id, ['product'], 'product');
    if (entry.data.stage !== 'retired' || !entry.data.retired) throw invalid(`${titleOf(entry)} is not retired.`, { field: 'stage' });
    const left = restoreDaysLeft(entry.data.retired.at, clock.iso(), restoreDays());
    if (!left) throw new Problem('product-retired', `${titleOf(entry)} was retired more than ${restoreDays()} days ago: it can no longer be restored.`);
    const record = await store.update(entry.path, (cur) => {
      const { retired, ...rest } = cur.data;
      return { data: { ...rest, stage: retired.previous_stage ?? 'discovery', teammates: retired.teammates ?? [], restored: { at: clock.iso(), by: actor.id }, ...stamp(actor) } };
    }, { ifMatch: ifMatchOf(req), ...by(actor), source: 'api', event: 'product.restored' });
    return ok(record);
  }, { permission: 'write' });

  // ---------- strategic themes (R2) ----------

  function checkTheme(data, current = null) {
    oneOf(data.status, THEME_STATUSES, 'status');
    if (current?.status === 'retired' && data.status !== 'retired') throw invalid('A retired theme stays retired: it is kept for history and past releases.', { field: 'status' });
    if (!current && data.status === 'retired') throw invalid('A new theme cannot start retired.', { field: 'status' });
    personField(data.executive_owner, 'executive_owner');
    fail(measureProblems(data.measures, 'measures'));
    if (data.status === 'active' && !(data.measures ?? []).length) throw invalid('A theme needs at least one measure before it can be Active.', { field: 'measures' });
    listField(data.supports, 'supports');
    const bad = (data.supports ?? []).filter((p) => !ofType(p, 'portfolio'));
    if (bad.length) throw invalid(`supports names ${bad.join(', ')}, which ${bad.length === 1 ? 'is not a portfolio' : 'are not portfolios'}.`, { field: 'supports' });
    if (data.status === 'retired' && (data.supports ?? []).length && current?.status === 'retired') throw invalid('A retired theme supports no portfolio.', { field: 'supports' });
  }
  const themeView = (entry) => ({
    work: all('portfolio-epic', (e) => (e.data.themes ?? []).includes(entry.id)).map((e) => ({ id: e.id, title: titleOf(e), portfolio: e.data.portfolio ?? null, stage: e.data.stage })),
  });

  router.add('GET', '/themes', async ({ query }) => {
    const portfolio = query.get('portfolio');
    const status = query.get('status');
    if (status) oneOf(status, THEME_STATUSES, 'status');
    return page(query, listOf(query, { types: ['theme'], where: (portfolio || status) ? (e) => (!portfolio || (e.data.supports ?? []).includes(portfolio)) && (!status || e.data.status === status) : null }));
  }, { permission: 'read' });
  router.add('POST', '/themes', async ({ req, actor }) => {
    const input = await readJson(req);
    const title = requireText(input, 'title');
    const data = { title, status: 'proposed', measures: [], supports: [], ...fieldsOf(input, ['title']) };
    checkTheme(data);
    const record = await createNumbered('theme', title, data, input.body, actor);
    return created(record, `/v1/themes/${record.id}`);
  }, { permission: 'write' });
  router.add('GET', '/themes/{id}', async ({ req, params }) => {
    const entry = entryOf(params.id, ['theme'], 'strategic theme');
    const out = await readOne(req, entry);
    if (out.body && typeof out.body === 'object') out.body = { ...out.body, ...themeView(entry) };
    return out;
  }, { permission: 'read' });
  router.add('PATCH', '/themes/{id}', async ({ req, params, actor }) => patchOne({
    req, actor, entry: entryOf(params.id, ['theme'], 'strategic theme'),
    check: (data, current) => {
      // Retiring a theme takes it off its portfolios: they lose the link (the design's "Retire this theme").
      if (data.status === 'retired' && current.data.status !== 'retired') {
        data.retired = { at: clock.iso(), by: actor.id, supported: data.supports ?? [] };
        data.supports = [];
      }
      checkTheme(data, current.data);
    },
  }), { permission: 'write' });

  // ---------- value streams (R3) ----------

  function checkStream(data) {
    if (!ofType(data.portfolio, 'portfolio')) throw invalid(`A value stream belongs to one portfolio: portfolio must name one${data.portfolio ? ` (there is no ${data.portfolio})` : ''}.`, { field: 'portfolio' });
    amount(data.target_flow_h, 'target_flow_h');
    if (data.steps != null) {
      if (!Array.isArray(data.steps)) throw invalid('steps is a list of { name, products }, in order.', { field: 'steps' });
      data.steps.forEach((s, i) => {
        if (!s || typeof s !== 'object' || !String(s.name ?? '').trim()) throw invalid(`Step ${i + 1} needs a name.`, { field: `steps.${i}.name` });
        listField(s.products, `steps.${i}.products`);
        for (const p of s.products ?? []) {
          const product = ofType(p, 'product');
          if (!product) throw invalid(`Step ${i + 1} names ${p}, which is not a product.`, { field: `steps.${i}.products` });
          if (product.data.portfolio !== data.portfolio) throw invalid(`${titleOf(product)} is not in this stream's portfolio, so it can't deliver one of its steps. Move the product first.`, { field: `steps.${i}.products` });
        }
      });
    }
  }
  // R3.3: the actual flow time and throughput, where the factory can read them. It can't yet: nothing measures a
  // stream's flow, so they are null and the screen says so.
  const streamView = () => ({ flow: { actual_h: null, throughput_30d: null, measured: false } });

  router.add('GET', '/value-streams', async ({ query }) => {
    const portfolio = query.get('portfolio');
    const product = query.get('product');
    return page(query, listOf(query, { types: ['value-stream'], where: (portfolio || product) ? (e) => (!portfolio || e.data.portfolio === portfolio) && (!product || (e.data.steps ?? []).some((s) => (s.products ?? []).includes(product))) : null }));
  }, { permission: 'read' });
  router.add('POST', '/value-streams', async ({ req, actor }) => {
    const input = await readJson(req);
    const title = requireText(input, 'title');
    const data = { title, steps: [], ...fieldsOf(input, ['title']) };
    checkStream(data);
    const record = await createNumbered('value-stream', title, data, input.body, actor);
    return created(record, `/v1/value-streams/${record.id}`);
  }, { permission: 'write' });
  router.add('GET', '/value-streams/{id}', async ({ req, params }) => {
    const entry = entryOf(params.id, ['value-stream'], 'value stream');
    const out = await readOne(req, entry);
    if (out.body && typeof out.body === 'object') out.body = { ...out.body, ...streamView(entry) };
    return out;
  }, { permission: 'read' });
  router.add('PATCH', '/value-streams/{id}', async ({ req, params, actor }) => patchOne({
    req, actor, entry: entryOf(params.id, ['value-stream'], 'value stream'),
    locked: { portfolio: 'A value stream moves with POST /value-streams/{id}/move, which says which products lose their link.' },
    check: (data) => checkStream(data),
  }), { permission: 'write' });
  /** R3.4: moving a stream unlinks the products of other portfolios from its steps; without confirm it only warns. */
  router.add('POST', '/value-streams/{id}/move', async ({ req, params, actor }) => {
    const entry = entryOf(params.id, ['value-stream'], 'value stream');
    const input = await readJson(req);
    const to = ofType(input.portfolio, 'portfolio');
    if (!to) throw invalid(`portfolio must name the portfolio to move to${input.portfolio ? ` (there is no ${input.portfolio})` : ''}.`, { field: 'portfolio' });
    if (entry.data.portfolio === to.id) throw invalid(`${titleOf(entry)} is already in ${titleOf(to)}.`, { field: 'portfolio' });
    const linked = [...new Set((entry.data.steps ?? []).flatMap((s) => s.products ?? []))];
    const unlink = linked.filter((p) => index.get(p)?.data?.portfolio !== to.id);
    if (unlink.length && input.confirm !== true) {
      throw new Problem('confirm-needed', `Moving ${titleOf(entry)} to ${titleOf(to)} unlinks ${unlink.map((p) => titleOf(index.get(p))).join(', ')} from its steps: ${unlink.length === 1 ? 'it is' : 'they are'} in another portfolio. Send confirm: true to move it.`, { unlink });
    }
    const record = await store.update(entry.path, (cur) => ({
      data: { ...cur.data, portfolio: to.id, steps: (cur.data.steps ?? []).map((s) => ({ ...s, products: (s.products ?? []).filter((p) => !unlink.includes(p)) })), ...stamp(actor) },
    }), { ifMatch: ifMatchOf(req), ...by(actor), source: 'api', event: 'value_stream.moved', detail: { from: entry.data.portfolio, to: to.id, unlinked: unlink } });
    return ok(record, { unlinked_products: unlink });
  }, { permission: 'write' });

  // ---------- portfolios (R4) ----------

  function checkPortfolio(data) {
    personField(data.owner, 'owner');
    amount(data.budget_year, 'budget_year');
    if (data.wip_limit != null && !(Number.isInteger(Number(data.wip_limit)) && Number(data.wip_limit) > 0)) throw invalid('wip_limit is a whole number of epics, one or more.', { field: 'wip_limit' });
    if (data.approvers != null) data.approvers = approversOf(data.approvers);
  }
  router.add('GET', '/portfolios', async ({ query }) => page(query, listOf(query, { types: ['portfolio'] }), (e) => ({ ...summarize(e), ...portfolioLinks(e.id) })), { permission: 'read' });
  router.add('POST', '/portfolios', async ({ req, actor }) => {
    const input = await readJson(req);
    const title = requireText(input, 'title');
    const data = { title, ...fieldsOf(input, ['title', 'products', 'value_streams', 'themes']) };
    checkPortfolio(data);
    const record = await createNumbered('portfolio', title, data, input.body, actor);
    return created(record, `/v1/portfolios/${record.id}`);
  }, { permission: 'write' });
  router.add('GET', '/portfolios/{id}', async ({ req, params }) => {
    const entry = entryOf(params.id, ['portfolio'], 'portfolio');
    const out = await readOne(req, entry);
    if (out.body && typeof out.body === 'object') out.body = { ...out.body, ...portfolioLinks(entry.id) };
    return out;
  }, { permission: 'read' });
  router.add('PATCH', '/portfolios/{id}', async ({ req, params, actor }) => {
    const derived = 'is worked out from the records that name this portfolio: change it on them.';
    return patchOne({
      req, actor, entry: entryOf(params.id, ['portfolio'], 'portfolio'),
      locked: { products: `products ${derived}`, value_streams: `value_streams ${derived}`, themes: `themes ${derived}` },
      check: (data) => checkPortfolio(data),
    });
  }, { permission: 'write' });

  // ---------- goals and initiatives, and the Strategy roll-up (R1) ----------

  function checkGoal(data) {
    const scopes = ['product', 'portfolio'].filter((k) => data[k] != null);
    if (scopes.length !== 1) throw invalid('A goal belongs to a product or to a portfolio: name one of them.', { field: 'product' });
    if (data.product != null && !ofType(data.product, 'product')) throw invalid(`product must name a product (there is no ${data.product}).`, { field: 'product' });
    if (data.portfolio != null && !ofType(data.portfolio, 'portfolio')) throw invalid(`portfolio must name a portfolio (there is no ${data.portfolio}).`, { field: 'portfolio' });
    fail(measureProblems(data.key_results, 'key_results'));
  }
  function checkInitiative(data) {
    if (!ofType(data.goal, 'goal')) throw invalid(`An initiative links to a goal: goal must name one${data.goal ? ` (there is no ${data.goal})` : ''}.`, { field: 'goal' });
    personField(data.owner, 'owner');
    listField(data.epics, 'epics');
    const bad = (data.epics ?? []).filter((id) => index.get(id)?.type !== 'epic');
    if (bad.length) throw invalid(`epics names ${bad.join(', ')}, which ${bad.length === 1 ? 'is not an epic' : 'are not epics'}.`, { field: 'epics' });
  }

  router.add('GET', '/goals', async ({ query }) => {
    const product = query.get('product');
    const portfolio = query.get('portfolio');
    // R1.2: a goal is set per product and per portfolio; ?portfolio= also brings the goals of its products (the roll-up).
    const inPortfolio = (e) => e.data.portfolio === portfolio || (e.data.product && index.get(e.data.product)?.data?.portfolio === portfolio);
    return page(query, listOf(query, { types: ['goal'], where: (product || portfolio) ? (e) => (!product || e.data.product === product) && (!portfolio || inPortfolio(e)) : null }), (e) => ({ ...summarize(e), progress: goalProgress(e.data) }));
  }, { permission: 'read' });
  router.add('POST', '/goals', async ({ req, actor }) => {
    const input = await readJson(req);
    const title = requireText(input, 'title');
    // `product` is one the API sets on work items, so fieldsOf leaves it out: a goal names it itself (R1.2).
    const data = { title, key_results: [], ...fieldsOf(input, ['title']), ...(input.product != null ? { product: String(input.product) } : {}) };
    checkGoal(data);
    const record = await createNumbered('goal', title, data, input.body, actor);
    return created(record, `/v1/goals/${record.id}`);
  }, { permission: 'write' });
  router.add('GET', '/goals/{id}', async ({ req, params }) => {
    const entry = entryOf(params.id, ['goal'], 'goal');
    const out = await readOne(req, entry);
    if (out.body && typeof out.body === 'object') out.body = { ...out.body, ...goalView(entry) };
    return out;
  }, { permission: 'read' });
  router.add('PATCH', '/goals/{id}', async ({ req, params, actor }) => patchOne({ req, actor, entry: entryOf(params.id, ['goal'], 'goal'), check: (data) => checkGoal(data) }), { permission: 'write' });

  router.add('GET', '/initiatives', async ({ query }) => {
    const goal = query.get('goal');
    return page(query, listOf(query, { types: ['initiative'], where: goal ? (e) => e.data.goal === goal : null }), (e) => ({ ...summarize(e), progress: initiativeProgress(e.data.epics ?? []) }));
  }, { permission: 'read' });
  router.add('POST', '/initiatives', async ({ req, actor }) => {
    const input = await readJson(req);
    const title = requireText(input, 'title');
    const data = { title, epics: [], ...fieldsOf(input, ['title']) };
    checkInitiative(data);
    const record = await createNumbered('initiative', title, data, input.body, actor);
    return created(record, `/v1/initiatives/${record.id}`);
  }, { permission: 'write' });
  router.add('GET', '/initiatives/{id}', async ({ req, params }) => {
    const entry = entryOf(params.id, ['initiative'], 'initiative');
    const out = await readOne(req, entry);
    if (out.body && typeof out.body === 'object') out.body = { ...out.body, progress: initiativeProgress(entry.data.epics ?? []) };
    return out;
  }, { permission: 'read' });
  router.add('PATCH', '/initiatives/{id}', async ({ req, params, actor }) => patchOne({ req, actor, entry: entryOf(params.id, ['initiative'], 'initiative'), check: (data) => checkInitiative(data) }), { permission: 'write' });

  /**
   * R1.4: goals, their initiatives and progress on one page. For a product: its vision, positioning and target market
   * (CHG-017, its own) and its goals. For a portfolio: a roll-up of its own goals and its products' (not a second copy).
   */
  router.add('GET', '/strategy', async ({ query }) => {
    const productId = query.get('product');
    const portfolioId = query.get('portfolio');
    if (Boolean(productId) === Boolean(portfolioId)) throw new Problem('bad-request', 'Name a product or a portfolio: ?product= or ?portfolio=.');
    const scope = productId ? entryOf(productId, ['product'], 'product') : entryOf(portfolioId, ['portfolio'], 'portfolio');
    const products = productId ? [scope] : all('product', (e) => e.data.portfolio === scope.id);
    const goals = all('goal', (e) => (productId ? e.data.product === scope.id : e.data.portfolio === scope.id || products.some((p) => p.id === e.data.product)));
    const views = goals.map((g) => ({ ...summarize(g), ...goalView(g) }));
    return {
      status: 200,
      body: {
        scope: { type: scope.type, id: scope.id, title: titleOf(scope) },
        vision: productId ? scope.data.vision ?? null : null,
        positioning: productId ? scope.data.positioning ?? null : null,
        target_market: productId ? scope.data.target_market ?? null : null,
        products: products.map((p) => ({ id: p.id, title: titleOf(p), vision: p.data.vision ?? null })),
        goals: views,
        initiatives: views.flatMap((g) => g.initiatives.map((i) => ({ ...i, goal: g.id }))),
      },
    };
  }, { permission: 'read' });

  // ---------- portfolio epics and lean portfolio management (R6, R7) ----------

  function checkEpic(data, current = null) {
    const portfolio = ofType(data.portfolio, 'portfolio');
    if (!portfolio) throw invalid(`A portfolio epic belongs to a portfolio: portfolio must name one${data.portfolio ? ` (there is no ${data.portfolio})` : ''}.`, { field: 'portfolio' });
    personField(data.owner, 'owner');
    oneOf(data.size, SIZES, 'size');
    amount(data.cost_usd, 'cost_usd');
    fail(wsjfProblems(data.wsjf_inputs));
    textList(data.outcomes, 'outcomes');
    textList(data.leading_indicators, 'leading_indicators');
    if (data.hypothesis != null) {
      if (typeof data.hypothesis !== 'object' || Array.isArray(data.hypothesis)) throw invalid(`hypothesis is an object: ${HYPOTHESIS_FIELDS.join(', ')}.`, { field: 'hypothesis' });
      const unknown = Object.keys(data.hypothesis).filter((k) => !HYPOTHESIS_FIELDS.includes(k));
      if (unknown.length) throw invalid(`hypothesis has ${unknown.join(', ')}: its fields are ${HYPOTHESIS_FIELDS.join(', ')}.`, { field: 'hypothesis' });
    }
    for (const field of ['themes', 'value_streams', 'products']) listField(data[field], field);
    // R2.3: a retired theme is never assigned to new work; one already on the epic may stay.
    const had = new Set(current?.themes ?? []);
    for (const t of data.themes ?? []) {
      const theme = ofType(t, 'theme');
      if (!theme) throw invalid(`themes names ${t}, which is not a strategic theme.`, { field: 'themes' });
      if (theme.data.status === 'retired' && !had.has(t)) throw invalid(`${titleOf(theme)} is retired: it can't be assigned to new work.`, { field: 'themes' });
    }
    for (const v of data.value_streams ?? []) {
      const vs = ofType(v, 'value-stream');
      if (!vs) throw invalid(`value_streams names ${v}, which is not a value stream.`, { field: 'value_streams' });
      if (vs.data.portfolio !== portfolio.id) throw invalid(`${titleOf(vs)} is not one of ${titleOf(portfolio)}'s value streams.`, { field: 'value_streams' });
    }
    const touched = new Set(current?.products ?? []);
    for (const p of data.products ?? []) {
      const product = ofType(p, 'product');
      if (!product) throw invalid(`products names ${p}, which is not a product.`, { field: 'products' });
      if (!touched.has(p) && ['retired', 'sunset'].includes(product.data.stage)) throw invalid(`${titleOf(product)} is ${product.data.stage}: no new epics are made for it.`, { field: 'products' });
    }
    data.wsjf = wsjfOf(data.wsjf_inputs, data.size);
    if (data.wsjf === null) delete data.wsjf;
  }

  router.add('GET', '/portfolio-epics', async ({ query }) => {
    const portfolio = query.get('portfolio');
    const stage = query.get('stage');
    const product = query.get('product');
    const theme = query.get('theme');
    if (stage) oneOf(stage, EPIC_STAGES, 'stage');
    // R6.5: product teams see a portfolio epic only once it is Implementing: asked for by product, the earlier ones stay out.
    const where = (e) => (!portfolio || e.data.portfolio === portfolio) && (!stage || e.data.stage === stage)
      && (!theme || (e.data.themes ?? []).includes(theme))
      && (!product || ((e.data.products ?? []).includes(product) && ['implementing', 'done'].includes(e.data.stage)));
    const byRank = (a, b) => EPIC_STAGES.indexOf(a.data.stage) - EPIC_STAGES.indexOf(b.data.stage) || (Number(b.data.wsjf) || 0) - (Number(a.data.wsjf) || 0) || naturalCompare(a.id, b.id);
    return page(query, listOf(query, { types: ['portfolio-epic'], where }, byRank));
  }, { permission: 'read' });
  router.add('POST', '/portfolio-epics', async ({ req, actor }) => {
    const input = await readJson(req);
    const title = requireText(input, 'title');
    if (input.stage != null && input.stage !== 'captured') throw invalid('A new portfolio epic enters the Funnel (captured); it moves on with POST /portfolio-epics/{id}/move.', { field: 'stage' });
    const data = {
      title, stage: 'captured', themes: [], value_streams: [], products: [], outcomes: [], leading_indicators: [],
      ...fieldsOf(input, ['title', 'stage', 'wsjf', 'gonogo', 'product_epics', 'stage_history']),
      owner: input.owner ?? actor.id,
    };
    checkEpic(data);
    const record = await createNumbered('portfolio-epic', title, data, input.body, actor);
    return created(record, `/v1/portfolio-epics/${record.id}`);
  }, { permission: 'write' });
  router.add('GET', '/portfolio-epics/{id}', async ({ req, params }) => readOne(req, entryOf(params.id, ['portfolio-epic'], 'portfolio epic')), { permission: 'read' });
  router.add('PATCH', '/portfolio-epics/{id}', async ({ req, params, actor }) => {
    const moved = 'The stage changes with POST /portfolio-epics/{id}/move, which checks the WIP limit and opens the go/no-go decisions.';
    return patchOne({
      req, actor, entry: entryOf(params.id, ['portfolio-epic'], 'portfolio epic'),
      ignore: ['wsjf'],
      locked: {
        stage: moved, portfolio: 'portfolio cannot change: make a new epic in the other portfolio.',
        gonogo: 'go/no-go decisions are recorded by lean portfolio management (POST /decisions/{id}/decide).',
        product_epics: 'product epics are recorded as teammates draft them.', stage_history: 'stage_history is recorded by each move.',
      },
      check: (data, current) => checkEpic(data, current.data),
    });
  }, { permission: 'write' });

  /** Opens a go/no-go decision (R6.3): a gate of kind go-no-go, voted on by the portfolio's approvers (K05). */
  async function openDecision(epic, from, to, actor) {
    const portfolio = ofType(epic.data.portfolio, 'portfolio');
    const approvers = (portfolio?.data.approvers ?? []).filter((p) => isPerson(p) && isApprover(p));
    if (!approvers.length) throw invalid(`${titleOf(portfolio)} names no lean portfolio management approvers holding the Approver role, so nobody could decide the go/no-go. Add them to the portfolio first.`, { field: 'to' });
    const id = await ids.next('GNG');
    return store.create(`approvals/go-no-go/${id}.md`, {
      id, type: 'gate', gate: 'go-no-go', title: `Go/no-go: ${epic.id} ${epic.data.title} from ${from} to ${to}`, status: 'waiting-for-approval',
      record: epic.id, portfolio: portfolio.id, move: { from, to }, requested_by: actor.id, requested_at: clock.iso(),
      target_hours: decisionHours(), contents: [epic.id], checks: [], votes: approvers.map((person) => ({ person, vote: null })),
      ...stampNew(actor),
    }, `Lean portfolio management decides whether ${epic.id} moves from ${from} to ${to}.\n`, by(actor));
  }

  const implementingIn = (portfolioId, exceptId) => all('portfolio-epic', (e) => e.data.portfolio === portfolioId && e.data.stage === 'implementing' && e.id !== exceptId).length;
  const wipFor = (epic) => {
    const portfolio = ofType(epic.data.portfolio, 'portfolio');
    const limit = Number(portfolio?.data.wip_limit) > 0 ? Number(portfolio.data.wip_limit) : defaultWip();
    return wipProblem({ portfolio: titleOf(portfolio), limit, implementing: implementingIn(portfolio?.id, epic.id), epicId: epic.id });
  };
  const moved = (data, from, to, actor, decision = null) => ({
    ...data, stage: to,
    stage_history: [...(data.stage_history ?? []), { from, to, at: clock.iso(), by: actor.id, ...(decision ? { decision } : {}) }],
    gonogo: (data.gonogo ?? []).map((d) => (decision && d.decision === decision ? { ...d, used_at: clock.iso() } : d)),
  });

  /** R6.5: once an epic is Implementing, teammates draft its product epics, one per product (drafting.js). */
  async function startDrafting(epicId, actor) {
    if (!runs.kinds().includes('draft-product-epics')) return null;
    return runs.start({ kind: 'draft-product-epics', record: epicId, actor: actor.id, actorKind: actor.kind, input: { requested_by: actor.id } });
  }

  router.add('POST', '/portfolio-epics/{id}/move', async ({ req, params, actor, instance }) => {
    const entry = entryOf(params.id, ['portfolio-epic'], 'portfolio epic');
    const input = await readJson(req);
    const to = typeof input.to === 'string' ? input.to : '';
    const current = await store.read(entry.path);
    checkRevision(current, ifMatchOf(req));
    const epic = { ...current.data, id: current.id };
    const problems = moveProblems(epic, to);
    if (problems.length) throw invalid(problems.join(' '), { field: 'to' });
    const from = epic.stage ?? 'captured';
    if (to === 'implementing') {
      const full = wipFor(current);
      if (full) {
        audit({ action: 'portfolio_epic.move_refused', actor: actor.id, actor_kind: actor.kind, record: entry.id, reason: full, path: instance });
        throw new Problem('wip-limit', full);
      }
    }
    let decision = null;
    if (isGated(from, to)) {
      const decisions = (epic.gonogo ?? []).filter((d) => d.from === from && d.to === to);
      const go = decisions.find((d) => d.status === 'go' && !d.used_at);
      if (!go) {
        const open = decisions.find((d) => d.status === 'open');
        if (open) throw new Problem('decision-pending', `${entry.id} waits for the go/no-go decision ${open.decision}: lean portfolio management decides it.`);
        const gate = await openDecision(current, from, to, actor);
        const record = await store.update(entry.path, (cur) => ({
          data: { ...cur.data, gonogo: [...(cur.data.gonogo ?? []), { decision: gate.id, from, to, status: 'open', requested_by: actor.id, requested_at: clock.iso() }], ...stamp(actor) },
        }), { ifMatch: ifMatchOf(req), ...by(actor), source: 'api', event: 'portfolio_epic.decision_opened', detail: { decision: gate.id, from, to } });
        return { status: 202, body: { ...represent(record), decision: represent(gate) }, headers: { ETag: etag(record.revision), Location: `/v1/approvals/${gate.id}` } };
      }
      decision = go.decision;
    }
    const record = await store.update(entry.path, (cur) => ({ data: { ...moved(cur.data, from, to, actor, decision), ...stamp(actor) } }), {
      ifMatch: ifMatchOf(req), ...by(actor), source: 'api', event: 'portfolio_epic.moved', detail: { from, to, decision: decision ?? undefined },
    });
    const run = to === 'implementing' ? await startDrafting(entry.id, actor) : null;
    return ok(record, run ? { drafting_run: run.id } : {});
  }, { permission: 'write' });

  /**
   * What a decided go/no-go does to its epic (called by the approvals routes after a vote). Go: the epic makes the move
   * it asked for, if it is still where it was and, into Implementing, the WIP limit allows; otherwise the go is kept
   * and the next move uses it. No-go: the epic stays, with the reason.
   */
  async function followDecision(gateRecord, actor, reason = '') {
    const gate = gateRecord.data;
    if (gate.status === 'waiting-for-approval') return;
    const epicEntry = ofType(gate.record, 'portfolio-epic');
    if (!epicEntry) return;
    const outcome = gate.status === 'approved' ? 'go' : 'no-go';
    const { from, to } = gate.move ?? {};
    const before = await store.read(epicEntry.path);
    const willMove = outcome === 'go' && before.data.stage === from && !moveProblems({ ...before.data, id: before.id }, to).length && !(to === 'implementing' && wipFor(before));
    let didMove = false;
    await follow(epicEntry.path, (cur) => {
      let data = {
        ...cur.data,
        gonogo: (cur.data.gonogo ?? []).map((d) => (d.decision === gate.id ? { ...d, status: outcome, decided_by: actor.id, decided_at: clock.iso(), ...(outcome === 'no-go' && reason ? { reason } : {}) } : d)),
      };
      if (outcome === 'go' && cur.data.stage === from && !moveProblems({ ...cur.data, id: cur.id }, to).length) {
        const full = to === 'implementing' ? wipFor(cur) : null;
        if (full) data.gonogo = data.gonogo.map((d) => (d.decision === gate.id ? { ...d, waiting: full } : d));
        else {
          data = moved(data, from, to, actor, gate.id);
          didMove = true;
        }
      }
      return { data: { ...data, ...stamp(actor) } };
    }, actor, { event: willMove ? 'portfolio_epic.moved' : 'portfolio_epic.decided', detail: { decision: gate.id, outcome, from, to } });
    if (didMove && to === 'implementing') await startDrafting(epicEntry.id, actor);
  }

  // ---------- shared ----------

  /** A new numbered record in its folder: `product/<folder>/<PREFIX>-<n>-<slug>.md`, at revision 1. */
  async function createNumbered(type, title, data, body, actor) {
    const { folder, prefix } = PORTFOLIO_TYPES[type];
    const id = await ids.next(prefix);
    return store.create(`${folder}/${id}-${slug(title)}.md`, { id, type, ...data, title, ...stampNew(actor) }, typeof body === 'string' ? body : '', by(actor));
  }

  return { followDecision, productGates: (id) => ofType(id, 'product')?.data?.gates ?? {} };
}
