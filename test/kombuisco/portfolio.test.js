// K09: Product Studio's portfolio layer. The rules (WSJF, moves, gates), the phase's test script end to end through
// /v1, the products register's move, retire and restore, the Product folder the records live in, the move of K02's
// product records into the register, and the one-time import of the Product app's catalogue.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { startKombuisCo, tempRoot } from './helpers.js';
import { wsjfOf, moveProblems, gateProblems, keyFrom, keyResultProgress, restoreDaysLeft } from '../../src/kombuisco/portfolio/rules.js';

const HYPOTHESIS = {
  for: 'shoppers', who: 'want their order today', the: 'same-day delivery', is_a: 'fulfilment change',
  that: 'delivers orders placed by 14:00 the same day', unlike: 'next-day delivery', our_solution: 'books slots and routes drivers ahead',
};
const READY = { hypothesis: HYPOTHESIS, outcomes: ['Same-day share up to 90%'], leading_indicators: ['Slots booked a day ahead'], mvp: 'One store, orders under 30 lines.' };
const GATES = { 'product-package': ['lerato-m'], 'design-package': ['thabo-n'], 'build-package': ['thabo-n'], 'go-live': ['stevie', 'lerato-m'] };

// ---------- the rules ----------

test('WSJF is cost of delay over job size, to one decimal, and nothing until every input is given (R6.2)', () => {
  assert.equal(wsjfOf({ business_value: 8, time_criticality: 13, risk_reduction: 5 }, 'L'), 8.7);
  assert.equal(wsjfOf({ business_value: 8, time_criticality: 13, risk_reduction: 5, job_size: 2 }, 'L'), 13);
  assert.equal(wsjfOf({ business_value: 8, time_criticality: 13 }, 'L'), null);
  assert.equal(wsjfOf({ business_value: 8, time_criticality: 13, risk_reduction: 5 }, null), null);
});

test('an epic moves one stage on, or to done, once it has what the next stage needs (R6.2)', () => {
  const epic = { id: 'PEPIC-001', stage: 'captured', products: [] };
  assert.match(moveProblems(epic, 'analysing').join(' '), /moves on to reviewing/);
  assert.match(moveProblems(epic, 'reviewing').join(' '), /theme/);
  assert.deepEqual(moveProblems({ ...epic, themes: ['TH-001'] }, 'reviewing'), []);
  assert.match(moveProblems({ ...epic, stage: 'reviewing', themes: ['TH-001'], hypothesis: { for: 'x' } }, 'analysing').join(' '), /hypothesis/);
  assert.match(moveProblems({ ...epic, stage: 'analysing', themes: ['TH-001'], hypothesis: HYPOTHESIS }, 'ready').join(' '), /outcome|MVP/);
  assert.match(moveProblems({ ...epic, stage: 'ready', themes: ['TH-001'], ...READY }, 'implementing').join(' '), /product/);
  assert.deepEqual(moveProblems({ ...epic, stage: 'ready', themes: ['TH-001'], ...READY, products: ['delivery'] }, 'implementing'), []);
});

test('a gate\'s approvers are people holding the Approver role (R5.2)', () => {
  const people = { 'lerato-m': true, 'priya-s': false };
  const ctx = { isPerson: (id) => id in people, isApprover: (id) => people[id] === true };
  const said = (gates) => gateProblems(gates, ctx).map((p) => p.message).join(' ');
  assert.deepEqual(gateProblems({ 'product-package': ['lerato-m'] }, ctx), []);
  assert.match(said({ 'product-package': [] }), /product-package names none/);
  assert.match(said({ 'product-package': ['priya-s'] }), /Approver role/);
  assert.match(said({ 'product-package': ['ada'] }), /teammates never approve/);
  assert.match(said({ 'sign-off': ['lerato-m'] }), /not a gate/);
});

test('a product key, a key result\'s progress and the days left to restore', () => {
  assert.equal(keyFrom('Same Day Delivery'), 'SDD');
  assert.equal(keyFrom('Delivery'), 'DEL');
  assert.notEqual(keyFrom('Delivery', new Set(['DEL'])), 'DEL');
  assert.equal(keyResultProgress({ baseline: 60, target: 95, current: 81 }), 0.6);
  assert.equal(restoreDaysLeft('2026-12-01T00:00:00Z', '2026-12-09T00:00:00Z', 30), 22);
  assert.equal(restoreDaysLeft('2026-11-01T00:00:00Z', '2026-12-09T00:00:00Z', 30), 0);
});

// ---------- the API ----------

let k;
before(async () => { k = await startKombuisCo(); });
after(async () => { await k?.stop(); });

const post = (url, json, { as = 'stevie', etag } = {}) => k.request(url, { method: 'POST', json, as, headers: etag ? { 'if-match': etag } : {} });
const patch = (url, json, etag, as = 'stevie') => k.request(url, { method: 'PATCH', json, as, headers: { 'if-match': etag } });
const get = (url, as = 'stevie') => k.request(url, { as });

/** Moves an epic one stage, deciding the go/no-go when the move is gated. Returns the epic after the move. */
async function moveTo(id, to, { decider = 'lerato-m' } = {}) {
  const now = await get(`/v1/portfolio-epics/${id}`);
  const res = await post(`/v1/portfolio-epics/${id}/move`, { to }, { etag: now.headers.get('etag') });
  if (res.status !== 202) return res;
  const decided = await post(`/v1/decisions/${res.body.decision.id}/decide`, { decision: 'go' }, { as: decider, etag: '"1"' });
  assert.equal(decided.status, 200, JSON.stringify(decided.body));
  return get(`/v1/portfolio-epics/${id}`);
}

test('the test script: portfolio, value streams, theme, product with gate approvers, an epic through go/no-go to Implementing, the WIP limit, and the drafts (K09)', async () => {
  // A portfolio with two value streams and a theme.
  const pf = await post('/v1/portfolios', { title: 'Fulfilment', owner: 'lerato-m', budget_year: 2_000_000, wip_limit: 1, approvers: ['lerato-m'] });
  assert.equal(pf.status, 201, JSON.stringify(pf.body));
  const PF = pf.body.id;
  assert.match(PF, /^PF-\d+$/);
  assert.ok(await fs.stat(path.join(k.root, 'product', 'portfolios', `${PF}-fulfilment.md`)), 'the record is in the Product folder');
  const theme = await post('/v1/themes', { title: 'Same day for every order', status: 'active', supports: [PF], measures: [{ measure: 'Orders delivered the same day (%)', baseline: 60, target: 95, current: 72 }] });
  assert.equal(theme.status, 201, JSON.stringify(theme.body));
  const TH = theme.body.id;

  // A product with an approver for each gate; another product, Delivery (the sample story's), moved into the portfolio.
  const refused = await post('/v1/products', { title: 'Returns', portfolio: PF, gates: { ...GATES, 'build-package': ['priya-s'] } });
  assert.equal(refused.status, 422, 'a gate approver must hold the Approver role');
  const returns = await post('/v1/products', { title: 'Returns', portfolio: PF, gates: GATES, teammates: ['ada'] });
  assert.equal(returns.status, 201, JSON.stringify(returns.body));
  assert.equal(returns.body.stage, 'discovery');
  assert.ok(returns.body.key, 'a product gets a key');
  assert.ok(await fs.stat(path.join(k.root, 'product', 'products', 'returns.md')));
  const delivery = await get('/v1/products/delivery');
  const movedIn = await post('/v1/products/delivery/move', { portfolio: PF }, { etag: delivery.headers.get('etag') });
  assert.equal(movedIn.status, 200, JSON.stringify(movedIn.body));

  for (const title of ['Order to doorstep', 'Return to refund']) {
    const vs = await post('/v1/value-streams', { title, portfolio: PF, steps: [{ name: 'Start', products: ['delivery'] }, { name: 'End', products: ['returns'] }] });
    assert.equal(vs.status, 201, JSON.stringify(vs.body));
  }
  const portfolio = await get(`/v1/portfolios/${PF}`);
  assert.deepEqual(portfolio.body.products.map((p) => p.id ?? p).sort(), ['delivery', 'returns']);
  assert.equal(portfolio.body.value_streams.length, 2);
  assert.deepEqual(portfolio.body.themes.map((t) => t.id ?? t), [TH]);

  // A portfolio epic, through Reviewing and Analysing; Analysing to Ready opens a go/no-go decision.
  const epic = await post('/v1/portfolio-epics', { title: 'Same-day delivery everywhere', portfolio: PF, themes: [TH], products: ['delivery', 'returns'], size: 'L', wsjf_inputs: { business_value: 8, time_criticality: 13, risk_reduction: 5 }, ...READY });
  assert.equal(epic.status, 201, JSON.stringify(epic.body));
  assert.equal(epic.body.stage, 'captured');
  assert.equal(epic.body.wsjf, 8.7);
  const E = epic.body.id;
  assert.equal((await moveTo(E, 'reviewing')).body.stage, 'reviewing');
  assert.equal((await moveTo(E, 'analysing')).body.stage, 'analysing');

  const now = await get(`/v1/portfolio-epics/${E}`);
  const ask = await post(`/v1/portfolio-epics/${E}/move`, { to: 'ready' }, { etag: now.headers.get('etag') });
  assert.equal(ask.status, 202, 'the gated move waits for the decision');
  assert.equal(ask.body.stage, 'analysing');
  assert.equal(ask.body.decision.gate, 'go-no-go');
  assert.deepEqual(ask.body.decision.votes.map((v) => v.person), ['lerato-m']);
  const again = await post(`/v1/portfolio-epics/${E}/move`, { to: 'ready' }, { etag: ask.headers.get('etag') });
  assert.equal(again.status, 409);
  assert.match(again.body.type, /decision-pending/);
  // Teammates never decide (D10); a person not named on it does not either.
  assert.equal((await post(`/v1/decisions/${ask.body.decision.id}/decide`, { decision: 'go' }, { as: 'teammate:ada', etag: '"1"' })).status, 403);
  assert.equal((await post(`/v1/decisions/${ask.body.decision.id}/decide`, { decision: 'go' }, { as: 'thabo-n', etag: '"1"' })).status, 403);
  assert.equal((await post(`/v1/decisions/${ask.body.decision.id}/decide`, { decision: 'no-go' }, { as: 'lerato-m', etag: '"1"' })).status, 422, 'a no-go needs its reason');
  const go = await post(`/v1/decisions/${ask.body.decision.id}/decide`, { decision: 'go' }, { as: 'lerato-m', etag: '"1"' });
  assert.equal(go.status, 200, JSON.stringify(go.body));
  const ready = await get(`/v1/portfolio-epics/${E}`);
  assert.equal(ready.body.stage, 'ready', 'go moves the epic');
  assert.equal(ready.body.gonogo[0].status, 'go');

  // No product epics yet: teammates draft them only once the epic is Implementing.
  const drafts = () => k.kombuisco.index.list({ types: ['epic'], where: (e) => e.data.portfolio_epic === E });
  assert.equal(drafts().length, 0);
  const forProducts = await get('/v1/portfolio-epics?product=returns');
  assert.ok(!forProducts.body.items.some((x) => x.id === E), 'a product team sees an epic once it is Implementing');

  const implementing = await moveTo(E, 'implementing');
  assert.equal(implementing.body.stage, 'implementing');
  await k.kombuisco.runs.settled();
  const made = drafts();
  assert.deepEqual(made.map((e) => e.data.product).sort(), ['delivery', 'returns'], 'one product epic per product');
  for (const e of made) {
    assert.equal(e.data.status, 'draft');
    assert.equal(e.data.created_by, 'ada', 'drafted by the product\'s teammate');
    assert.deepEqual(e.data.approvers, GATES['product-package'], 'people decide: the product-package approvers');
  }
  const linked = await get(`/v1/portfolio-epics/${E}`);
  assert.equal(linked.body.product_epics.length, 2);
  assert.ok((await get('/v1/portfolio-epics?product=returns')).body.items.some((x) => x.id === E));

  // A second epic into Implementing beyond the WIP limit (1) is refused, with the reason.
  const second = await post('/v1/portfolio-epics', { title: 'Returns at the doorstep', portfolio: PF, themes: [TH], products: ['returns'], ...READY });
  const S = second.body.id;
  for (const to of ['reviewing', 'analysing', 'ready']) assert.equal((await moveTo(S, to)).body.stage, to);
  const blocked = await moveTo(S, 'implementing');
  assert.equal(blocked.status, 409);
  assert.match(blocked.body.type, /wip-limit/);
  assert.match(blocked.body.detail, /1/);
  assert.equal((await get(`/v1/portfolio-epics/${S}`)).body.stage, 'ready');

  // The strategy view of the portfolio, and the switcher's summary.
  const strategy = await get(`/v1/strategy?portfolio=${PF}`);
  assert.equal(strategy.status, 200);
  assert.equal(strategy.body.scope.id, PF);
  const summary = k.kombuisco.portfolios().find((p) => p.id === PF);
  assert.deepEqual(summary.products.sort(), ['Delivery', 'Returns']);
  assert.equal(summary.epics, 2);
});

test('a retired product is read-only, without teammates, and can be restored within 30 days (R5.4)', async () => {
  const p = await post('/v1/products', { title: 'Gift cards', teammates: ['ada'] });
  assert.equal(p.status, 201, JSON.stringify(p.body));
  const wrong = await post('/v1/products/gift-cards/retire', { confirm: 'gift' }, { etag: p.headers.get('etag') });
  assert.equal(wrong.status, 422, 'the name must be typed to retire it');
  const retired = await post('/v1/products/gift-cards/retire', { confirm: 'Gift cards', reason: 'No longer sold' }, { etag: p.headers.get('etag') });
  assert.equal(retired.status, 200, JSON.stringify(retired.body));
  assert.equal(retired.body.stage, 'retired');
  assert.deepEqual(retired.body.teammates, []);
  const edit = await patch('/v1/products/gift-cards', { owner: 'lerato-m' }, retired.headers.get('etag'));
  assert.equal(edit.status, 409);
  assert.match(edit.body.type, /product-retired/);
  const idea = await post('/v1/work-items', { type: 'idea', title: 'Gift card top-ups', product: 'gift-cards' });
  assert.equal(idea.status, 409);
  const restored = await post('/v1/products/gift-cards/restore', undefined, { etag: retired.headers.get('etag') });
  assert.equal(restored.status, 200, JSON.stringify(restored.body));
  assert.equal(restored.body.stage, 'discovery');
  assert.deepEqual(restored.body.teammates, ['ada']);
});

test('a retired theme comes off its portfolios and is never assigned to new work (R2)', async () => {
  const pf = await post('/v1/portfolios', { title: 'Loyalty' });
  const th = await post('/v1/themes', { title: 'Loyal shoppers', supports: [pf.body.id] });
  assert.equal(th.status, 201);
  assert.equal(th.body.status, 'proposed');
  const active = await patch(`/v1/themes/${th.body.id}`, { status: 'active' }, th.headers.get('etag'));
  assert.equal(active.status, 422, 'an active theme has a measure');
  const retired = await patch(`/v1/themes/${th.body.id}`, { status: 'retired' }, th.headers.get('etag'));
  assert.equal(retired.status, 200, JSON.stringify(retired.body));
  assert.deepEqual(retired.body.supports, []);
  const epic = await post('/v1/portfolio-epics', { title: 'Points for reviews', portfolio: pf.body.id, themes: [th.body.id] });
  assert.equal(epic.status, 422);
});

test('moving a value stream asks first, then unlinks the products of other portfolios (R3.4)', async () => {
  const a = await post('/v1/portfolios', { title: 'Stores' });
  const b = await post('/v1/portfolios', { title: 'Online' });
  const p = await post('/v1/products', { title: 'Store pickup', portfolio: a.body.id });
  const vs = await post('/v1/value-streams', { title: 'Click and collect', portfolio: a.body.id, steps: [{ name: 'Picked', products: [p.body.id] }] });
  assert.equal(vs.status, 201, JSON.stringify(vs.body));
  const ask = await post(`/v1/value-streams/${vs.body.id}/move`, { portfolio: b.body.id }, { etag: vs.headers.get('etag') });
  assert.equal(ask.status, 409);
  assert.match(ask.body.type, /confirm-needed/);
  assert.deepEqual(ask.body.unlink, [p.body.id]);
  const moved = await post(`/v1/value-streams/${vs.body.id}/move`, { portfolio: b.body.id, confirm: true }, { etag: vs.headers.get('etag') });
  assert.equal(moved.status, 200, JSON.stringify(moved.body));
  assert.equal(moved.body.portfolio, b.body.id);
  assert.deepEqual(moved.body.steps[0].products, []);
});

// ---------- where the records live ----------

test('the records live in the Product folder; its other files are left alone and never indexed', async () => {
  const root = await tempRoot();
  const productDir = await tempRoot();
  // The Product app's own documents in the same folders (NooblyJS Phase 17): no `type`, so not the factory's.
  await fs.mkdir(path.join(productDir, 'portfolios'), { recursive: true });
  const legacy = '---\nid: pfl_digital\nname: Digital\n---\n# Digital\n';
  await fs.writeFile(path.join(productDir, 'portfolios', 'pfl_digital.md'), legacy);
  await fs.writeFile(path.join(productDir, 'catalogue.yaml'), 'themes: []\n');
  const s = await startKombuisCo({ root, story: false, areas: { product: productDir } });
  try {
    const pf = await s.request('/v1/portfolios', { method: 'POST', json: { title: 'Digital' } });
    assert.equal(pf.status, 201, JSON.stringify(pf.body));
    assert.ok(await fs.stat(path.join(productDir, 'portfolios', `${pf.body.id}-digital.md`)));
    assert.equal(await fs.stat(path.join(root, 'product')).then(() => true, () => false), false, 'nothing in the factory folder');
    assert.ok(!s.kombuisco.index.get('pfl_digital'), 'not indexed');
    assert.equal(await fs.readFile(path.join(productDir, 'portfolios', 'pfl_digital.md'), 'utf8'), legacy, 'untouched');
    assert.equal((await s.request('/v1/portfolios')).body.items.length, 1);
  } finally {
    await s.stop();
    await fs.rm(productDir, { recursive: true, force: true });
  }
});

test('a K02 product record moves into the products register at the next start, once', async () => {
  const s = await startKombuisCo({ story: false, watch: false });
  const root = s.root;
  await fs.mkdir(path.join(root, 'products', 'loyalty'), { recursive: true });
  await fs.writeFile(path.join(root, 'products', 'loyalty', 'product.md'), '---\nid: loyalty\ntype: product\ntitle: Loyalty\nrevision: 3\n---\n# Loyalty\n');
  await s.stop({ keep: true });
  const again = await startKombuisCo({ root, story: false, watch: false });
  try {
    assert.deepEqual(again.kombuisco.movedProducts, ['loyalty']);
    const p = await again.request('/v1/products/loyalty');
    assert.equal(p.status, 200, JSON.stringify(p.body));
    assert.equal(p.body.path, 'product/products/loyalty.md');
    assert.equal(p.body.stage, 'discovery');
    assert.ok(await fs.stat(path.join(root, 'products', 'loyalty', 'product.md.moved')));
  } finally {
    await again.stop({ keep: true });
  }
  const third = await startKombuisCo({ root, story: false, watch: false });
  assert.deepEqual(third.kombuisco.movedProducts, []);
  await third.stop();
});

test('the Product catalogue is imported once into the portfolio layer (owner decision, 2026-12-09)', async () => {
  const s = await startKombuisCo({ story: false, watch: false });
  try {
    const dir = path.join(s.root, 'product');
    await fs.mkdir(path.join(dir, 'portfolios'), { recursive: true });
    await fs.writeFile(path.join(dir, 'catalogue.yaml'), [
      'themes:', '  - { name: Solve the every day }',
      'portfolios:', '  - { id: pfl_digital, name: Digital, themes: [Solve the every day] }',
      'valueStreams:', '  - { id: vs_commerce, name: Digital Commerce, portfolio: Digital }',
      'products:', '  - { name: Checkout, portfolio: Digital, valueStream: Digital Commerce, repositories: [acme/web-storefront] }',
      '  - { name: Delivery, portfolio: Digital, valueStream: Digital Commerce }',
      'epics:', '  - { id: PEPIC-007, kind: portfolio-epic, name: One basket, portfolio: Digital }',
    ].join('\n'));
    await fs.writeFile(path.join(dir, 'portfolios', 'pfl_digital.md'), '---\nid: pfl_digital\n---\nWhat Digital is for.\n');
    await fs.mkdir(path.join(dir, 'objectives'), { recursive: true });
    await fs.writeFile(path.join(dir, 'objectives', 'OBJ-01.md'), [
      '---', 'id: OBJ-01', 'title: Fewer abandoned checkouts', 'horizon: now', 'portfolio: Digital', 'owner: lerato-m',
      'keyResults:', "  - { id: KR-01-1, measure: Checkouts abandoned at payment, start: 14%, target: 9%, readings: [{ value: 13%, at: '2026-10-05T09:00:00.000Z' }] }",
      '---', '', 'Customers who reach payment finish their order.', '',
    ].join('\n'));
    const result = await s.kombuisco.importCatalogue();
    assert.deepEqual(result, { imported: true, counts: { portfolios: 1, themes: 1, value_streams: 1, products: 2, portfolio_epics: 1, goals: 1 } });
    const [pf] = (await s.request('/v1/portfolios')).body.items;
    assert.equal(pf.title, 'Digital');
    assert.match((await s.request(`/v1/portfolios/${pf.id}`)).body.body, /What Digital is for/);
    const theme = (await s.request('/v1/themes')).body.items[0];
    assert.equal(theme.status, 'proposed');
    const checkout = await s.request('/v1/products/checkout');
    assert.equal(checkout.body.portfolio, pf.id);
    assert.deepEqual(checkout.body.integrations.bitbucket.repositories, ['acme/web-storefront']);
    const [vs] = (await s.request('/v1/value-streams')).body.items;
    assert.deepEqual((await s.request(`/v1/value-streams/${vs.id}`)).body.steps[0].products.sort(), ['checkout', 'delivery']);
    assert.equal((await s.request('/v1/portfolio-epics/PEPIC-007')).body.stage, 'captured');
    const [goal] = (await s.request(`/v1/goals?portfolio=${pf.id}`)).body.items;
    assert.equal(goal.legacy_id, 'OBJ-01');
    const kr = (await s.request(`/v1/goals/${goal.id}`)).body.key_results[0];
    assert.deepEqual([kr.baseline, kr.target, kr.current, kr.unit], [14, 9, 13, '%']);
    assert.equal(kr.progress, 0.2);
    assert.deepEqual(await s.kombuisco.importCatalogue(), { imported: false, reason: 'already imported' });
  } finally {
    await s.stop();
  }
});
