// Kombuis K02 task 14 (R1.1, R1.2): the OpenAPI 3.1 file is the contract. Every route the API serves is in it and every
// operation in it is served, with the same permission; every operation answers with a documented status, body shape and
// headers; every error is a documented problem document.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startKombuisCo } from './helpers.js';
import { loadContract, check, deref, refsIn, resolveRef } from './schema.js';

const doc = loadContract();
const METHODS = ['get', 'post', 'patch', 'put', 'delete'];
const operations = Object.entries(doc.paths).flatMap(([p, item]) => METHODS.filter((m) => item[m]).map((m) => ({
  path: p, method: m.toUpperCase(), op: item[m], key: `${m.toUpperCase()} ${p}`,
  parameters: [...(item.parameters ?? []), ...(item[m].parameters ?? [])].map((x) => deref(doc, x)),
})));

let k;
// K03: local sign-in for Stevie, and the Bitbucket integration's client secret, so the sign-in routes can succeed.
const SERVICE_SECRET = 'contract-test-service-secret-0123456789';
before(async () => {
  k = await startKombuisCo({
    watch: false,
    env: { KOMBUISCO_SERVICE_BITBUCKET_SECRET: SERVICE_SECRET },
    verifyLocal: async (email, password) => (email === 'stevie@noobly.local' && password === 'correct horse' ? { id: 'stevie', name: 'Stevie' } : null),
  });
  // K09: a first portfolio, so the plan's value stream has somewhere to move to (PF-001).
  assert.equal((await k.request('/v1/portfolios', { method: 'POST', json: { title: 'Stores' } })).status, 201);
});
const signedIn = {}; // the refresh token the sign-in steps pass along
after(async () => { await k?.stop(); });

/** Checks an answer against the operation's documented response. */
function conforms(operation, res, label = operation.key) {
  const documented = operation.op.responses[String(res.status)];
  assert.ok(documented, `${label}: answered ${res.status}, which openapi.yaml does not document (${JSON.stringify(res.body).slice(0, 200)})`);
  const response = deref(doc, documented);
  for (const name of Object.keys(response.headers ?? {})) assert.ok(res.headers.get(name), `${label} ${res.status}: header ${name} is documented but missing`);
  const type = (res.type || '').split(';')[0];
  if (!response.content) return;
  const media = response.content[type];
  assert.ok(media, `${label} ${res.status}: content type ${type} is not documented (${Object.keys(response.content).join(', ')})`);
  if (/json/.test(type)) {
    const errors = check(doc, media.schema, res.body);
    assert.deepEqual(errors, [], `${label} ${res.status}: the body does not fit its schema`);
  }
}

test('the contract is OpenAPI 3.1, every $ref resolves, and operation ids are unique', () => {
  assert.equal(doc.openapi, '3.1.0');
  assert.deepEqual(doc.servers, [{ url: '/v1' }]);
  for (const ref of refsIn(doc)) assert.doesNotThrow(() => resolveRef(doc, ref), ref);
  const ids = operations.map((o) => o.op.operationId);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every(Boolean), 'every operation has an operationId');
  // R1.4: the resources of the architecture are all there.
  for (const resource of ['/products', '/work-items', '/artifacts', '/approvals', '/handovers', '/teammates', '/runs', '/commons/channels', '/commons/channels/{id}/posts', '/settings', '/events']) {
    assert.ok(doc.paths[resource], resource);
  }
});

test('every route the API serves is in the contract, and every operation in the contract is served, with the same permission', () => {
  const served = new Map(k.kombuisco.router.routes.map((r) => [`${r.method} ${r.pattern}`, r]));
  assert.deepEqual([...served.keys()].sort(), operations.map((o) => o.key).sort());
  for (const o of operations) {
    const route = served.get(o.key);
    const isPublic = Array.isArray(o.op.security) && o.op.security.length === 0;
    assert.equal(Boolean(route.public), isPublic, `${o.key}: public in one and not the other`);
    if (!isPublic) assert.equal(route.permission, o.op['x-permission'], `${o.key}: permission`);
  }
});

test('every operation that needs sign-in answers 401 with a documented problem when nobody is signed in', async () => {
  for (const o of operations.filter((x) => !(Array.isArray(x.op.security) && x.op.security.length === 0))) {
    const url = `/v1${o.path.replace(/\{(\w+)\}/g, 'x')}${o.key === 'GET /search' ? '?q=x' : ''}`;
    const res = await k.request(url, { method: o.method, as: null, json: o.method === 'GET' ? undefined : {} });
    assert.equal(res.status, 401, o.key);
    conforms(o, res);
  }
});

// One request per operation that the contract says succeeds, in an order where each finds what it needs.
const PLAN = [
  ['GET /openapi.yaml', () => ({ url: '/v1/openapi.yaml' })],
  ['GET /problems', () => ({ url: '/v1/problems' })],
  ['GET /problems/{code}', () => ({ url: '/v1/problems/stale-revision' })],
  ['POST /auth/session', () => ({ url: '/v1/auth/session', json: { provider: 'local', email: 'stevie@noobly.local', password: 'correct horse' } })],
  ['POST /auth/refresh', () => ({ url: '/v1/auth/refresh', json: { refresh_token: signedIn.refresh } })],
  ['GET /auth/me', () => ({ url: '/v1/auth/me' })],
  ['POST /auth/token', () => ({ url: '/v1/auth/token', json: { grant_type: 'client_credentials', client_id: 'bitbucket', client_secret: SERVICE_SECRET } })],
  ['DELETE /auth/session', () => ({ url: '/v1/auth/session', json: { refresh_token: signedIn.refresh } })],
  ['POST /products', () => ({ json: { title: 'Returns' }, url: '/v1/products' })],
  ['GET /products', () => ({ url: '/v1/products' })],
  ['GET /products/{id}', () => ({ url: '/v1/products/returns' })],
  ['PATCH /products/{id}', () => ({ url: '/v1/products/returns', etag: '"1"', json: { owner: 'lerato-m' } })],
  // K09: the portfolio layer.
  ['POST /portfolios', () => ({ url: '/v1/portfolios', json: { title: 'Customer journeys', owner: 'lerato-m', approvers: ['stevie'], wip_limit: 2 } })],
  ['GET /portfolios', () => ({ url: '/v1/portfolios' })],
  ['GET /portfolios/{id}', () => ({ url: '/v1/portfolios/PF-002' })],
  ['PATCH /portfolios/{id}', () => ({ url: '/v1/portfolios/PF-002', etag: '"1"', json: { budget_year: 1200000 } })],
  ['POST /products/{id}/move', () => ({ url: '/v1/products/returns/move', etag: '"2"', json: { portfolio: 'PF-002' } })],
  ['POST /themes', () => ({ url: '/v1/themes', json: { title: 'Same-day for every order', status: 'active', supports: ['PF-002'], measures: [{ measure: 'Orders delivered the same day (%)', baseline: 60, target: 95, current: 72 }] } })],
  ['GET /themes', () => ({ url: '/v1/themes?portfolio=PF-002' })],
  ['GET /themes/{id}', () => ({ url: '/v1/themes/TH-001' })],
  ['PATCH /themes/{id}', () => ({ url: '/v1/themes/TH-001', etag: '"1"', json: { horizon: 'FY27' } })],
  ['POST /value-streams', () => ({ url: '/v1/value-streams', json: { title: 'Order to delivery', portfolio: 'PF-002', serves: 'Shoppers', steps: [{ name: 'Order placed', products: ['returns'] }, { name: 'Delivered', products: [] }] } })],
  ['GET /value-streams', () => ({ url: '/v1/value-streams?portfolio=PF-002' })],
  ['GET /value-streams/{id}', () => ({ url: '/v1/value-streams/VS-001' })],
  ['PATCH /value-streams/{id}', () => ({ url: '/v1/value-streams/VS-001', etag: '"1"', json: { target_flow_h: 24 } })],
  ['POST /value-streams/{id}/move', () => ({ url: '/v1/value-streams/VS-001/move', etag: '"2"', json: { portfolio: 'PF-001', confirm: true } })],
  ['POST /products/{id}/retire', () => ({ url: '/v1/products/returns/retire', etag: '"3"', json: { confirm: 'Returns', reason: 'Folded into Delivery' } })],
  ['POST /products/{id}/restore', () => ({ url: '/v1/products/returns/restore', etag: '"4"' })],
  ['POST /goals', () => ({ url: '/v1/goals', json: { title: 'Same-day dispatch for most orders', product: 'delivery', period: 'FY27', key_results: [{ measure: 'Orders dispatched the same day (%)', baseline: 81, target: 95, current: 88 }] } })],
  ['GET /goals', () => ({ url: '/v1/goals?product=delivery' })],
  ['GET /goals/{id}', () => ({ url: '/v1/goals/GOAL-001' })],
  ['PATCH /goals/{id}', () => ({ url: '/v1/goals/GOAL-001', etag: '"1"', json: { period: 'FY27 H1' } })],
  ['POST /initiatives', () => ({ url: '/v1/initiatives', json: { title: 'Slots at checkout', goal: 'GOAL-001', owner: 'lerato-m', epics: ['EP-031'] } })],
  ['GET /initiatives', () => ({ url: '/v1/initiatives?goal=GOAL-001' })],
  ['GET /initiatives/{id}', () => ({ url: '/v1/initiatives/INIT-001' })],
  ['PATCH /initiatives/{id}', () => ({ url: '/v1/initiatives/INIT-001', etag: '"1"', json: { owner: 'thabo-n' } })],
  ['GET /strategy', () => ({ url: '/v1/strategy?product=delivery' })],
  ['POST /portfolio-epics', () => ({
    url: '/v1/portfolio-epics',
    json: {
      title: 'Same-day delivery everywhere', portfolio: 'PF-002', owner: 'lerato-m', themes: ['TH-001'], products: ['delivery'],
      hypothesis: { for: 'shoppers', who: 'want their order today', the: 'same-day delivery', is_a: 'fulfilment change', that: 'delivers orders placed by 14:00 the same day', unlike: 'next-day delivery', our_solution: 'books slots and routes drivers ahead' },
      outcomes: ['Same-day share up to 90%'], leading_indicators: ['Slots booked a day ahead'], mvp: 'One store, orders under 30 lines.', size: 'L',
      wsjf_inputs: { business_value: 8, time_criticality: 13, risk_reduction: 5 },
    },
  })],
  ['GET /portfolio-epics', () => ({ url: '/v1/portfolio-epics?portfolio=PF-002' })],
  ['GET /portfolio-epics/{id}', () => ({ url: '/v1/portfolio-epics/PEPIC-001' })],
  ['PATCH /portfolio-epics/{id}', () => ({ url: '/v1/portfolio-epics/PEPIC-001', etag: '"1"', json: { cost_usd: 1800000 } })],
  ['POST /portfolio-epics/{id}/move', () => ({ url: '/v1/portfolio-epics/PEPIC-001/move', etag: '"2"', json: { to: 'reviewing' } })],
  ['POST /decisions/{id}/decide', async () => {
    // On to Analysing, then Ready, which opens the go/no-go decision this decides.
    const a = await k.request('/v1/portfolio-epics/PEPIC-001/move', { method: 'POST', json: { to: 'analysing' }, headers: { 'if-match': '"3"' } });
    assert.equal(a.status, 200, JSON.stringify(a.body));
    const b = await k.request('/v1/portfolio-epics/PEPIC-001/move', { method: 'POST', json: { to: 'ready' }, headers: { 'if-match': a.headers.get('etag') } });
    assert.equal(b.status, 202, JSON.stringify(b.body));
    return { url: `/v1/decisions/${b.body.decision.id}/decide`, etag: '"1"', json: { decision: 'go' } };
  }],
  ['POST /work-items', () => ({ url: '/v1/work-items', json: { type: 'task', product: 'delivery', epic: 'EP-031', story: 'ST-311', title: 'Slot picker keyboard support' } })],
  ['GET /work-items', () => ({ url: '/v1/work-items?type=task&epic=EP-031' })],
  ['GET /work-items/{id}', () => ({ url: '/v1/work-items/ST-311' })],
  ['PATCH /work-items/{id}', () => ({ url: '/v1/work-items/ST-311', etag: '"1"', json: { status: 'in-progress' } })],
  ['POST /artifacts', () => ({ url: '/v1/artifacts', json: { kind: 'test-case', product: 'delivery', epic: 'EP-031', title: 'A full slot cannot be picked' } })],
  ['GET /artifacts', () => ({ url: '/v1/artifacts?kind=adr' })],
  ['GET /artifacts/{id}', () => ({ url: '/v1/artifacts/ADR-020' })],
  ['PATCH /artifacts/{id}', () => ({ url: '/v1/artifacts/ADR-020', etag: '"1"', json: { status: 'accepted' } })],
  ['POST /approvals', () => ({ url: '/v1/approvals', json: { gate: 'build-package', record: 'EP-031' } })],
  ['GET /approvals', () => ({ url: '/v1/approvals?record=EP-031' })],
  ['GET /approvals/{id}', () => ({ url: '/v1/approvals/PP-031' })],
  ['PATCH /approvals/{id}', () => ({ url: '/v1/approvals/PP-031', etag: '"1"', json: { target_hours: 12 } })],
  ['POST /approvals/{id}/votes', () => ({ url: '/v1/approvals/PP-031/votes', etag: '"2"', json: { vote: 'approve' } })],
  ['POST /delegations', () => ({ url: '/v1/delegations', json: { delegate: 'thabo-n', from_date: '2026-12-20', to_date: '2026-12-31', reason: 'On leave' } })],
  ['GET /delegations', () => ({ url: '/v1/delegations?active=true' })],
  ['GET /delegations/{id}', () => ({ url: '/v1/delegations/DEL-001' })],
  ['POST /handovers', () => ({ url: '/v1/handovers', json: { record: 'EP-031', from: 'product', to: 'design', gate: 'PP-031' } })],
  ['GET /handovers', () => ({ url: '/v1/handovers' })],
  ['GET /handovers/{id}', () => ({ url: '/v1/handovers/HO-001' })],
  ['PATCH /handovers/{id}', () => ({ url: '/v1/handovers/HO-001', etag: '"1"', json: { status: 'done' } })],
  ['POST /teammates', () => ({ url: '/v1/teammates', json: { name: 'Nia', job_title: 'Knowledge teammate', studio: 'design' } })],
  ['GET /teammates', () => ({ url: '/v1/teammates' })],
  ['GET /teammates/{id}', () => ({ url: '/v1/teammates/bo' })],
  ['PATCH /teammates/{id}', () => ({ url: '/v1/teammates/kit', etag: '"1"', json: { stage: 'onboarding' } })],
  ['POST /teammates/{id}/hire-steps', () => ({ url: '/v1/teammates/sre-agent/hire-steps', etag: '"1"', json: { step: 'template', note: 'Hired from the template.' } })],
  ['GET /teammates/{id}/memory', () => ({ url: '/v1/teammates/ada/memory', as: 'lerato-m' })],
  ['POST /teammates/{id}/memory', () => ({ url: '/v1/teammates/bo/memory', as: 'priya-s', json: { title: 'Review feedback', body: 'Reviewers want a rollback note in every migration.' } })],
  ['GET /teammates/{id}/memory/{note}', () => ({ url: '/v1/teammates/ada/memory/MEM-001', as: 'lerato-m' })],
  ['POST /runs', () => ({ url: '/v1/runs', json: { kind: 'index-check' } })],
  ['GET /runs', () => ({ url: '/v1/runs' })],
  ['GET /runs/{id}', () => ({ url: '/v1/runs/RUN-0001' })],
  ['POST /commons/channels', () => ({ url: '/v1/commons/channels', json: { kind: 'work-item', record: 'ST-311' } })],
  ['GET /commons/channels', () => ({ url: '/v1/commons/channels' })],
  ['GET /commons/channels/{id}', () => ({ url: '/v1/commons/channels/story-ST-311' })],
  ['POST /commons/channels/{id}/posts', () => ({ url: '/v1/commons/channels/story-ST-311/posts', json: { kind: 'working-on', body: 'Adding keyboard support to the slot picker.' } })],
  ['GET /commons/channels/{id}/posts', () => ({ url: '/v1/commons/channels/epic-EP-031/posts' })],
  ['GET /commons/posts', () => ({ url: '/v1/commons/posts?notify=me' })],
  ['GET /settings', () => ({ url: '/v1/settings' })],
  ['GET /settings/{name}', () => ({ url: '/v1/settings/quality-gates' })],
  ['PATCH /settings/{name}', () => ({ url: '/v1/settings/factory', etag: '"1"', json: { instance_name: 'Acme Retail factory (test)' } })],
  ['GET /search', () => ({ url: '/v1/search?q=slot' })],
  ['GET /records/{id}', () => ({ url: '/v1/records/EP-031' })],
  ['GET /records/{id}/activity', () => ({ url: '/v1/records/EP-031/activity' })],
  ['GET /index', () => ({ url: '/v1/index' })],
  ['POST /index/rebuild', () => ({ url: '/v1/index/rebuild' })],
];

test('every operation answers its success with the documented status, headers and body shape', async () => {
  assert.deepEqual(PLAN.map(([key]) => key).sort(), operations.map((o) => o.key).filter((key) => key !== 'GET /events').sort(), 'the plan covers every operation but the stream (next test)');
  const byKey = new Map(operations.map((o) => [o.key, o]));
  for (const [key, make] of PLAN) {
    const o = byKey.get(key);
    const { url, json, etag, as } = await make();
    const res = await k.request(url, { method: o.method, json, as, headers: etag ? { 'if-match': etag } : {} });
    assert.ok(res.status < 300, `${key}: ${res.status} ${JSON.stringify(res.body).slice(0, 300)}`);
    conforms(o, res);
    if (res.body?.refresh_token) signedIn.refresh = res.body.refresh_token;
    if (key === 'POST /runs') await k.kombuisco.runs.settled();
  }
});

test('the event stream answers as documented', async () => {
  const controller = new AbortController();
  const res = await fetch(`${k.base}/v1/events?product=delivery`, { headers: { 'x-test-person': 'stevie' }, signal: controller.signal });
  conforms(operations.find((o) => o.key === 'GET /events'), { status: res.status, headers: res.headers, type: res.headers.get('content-type'), body: null });
  controller.abort();
  const hidden = await k.request('/v1/events?channel=security', { as: 'priya-s' });
  conforms(operations.find((o) => o.key === 'GET /events'), hidden);
  assert.equal(hidden.status, 404);
});

test('the documented errors come back in their documented shape: 404 for each single record, 428 and 409 for each update', async () => {
  for (const o of operations.filter((x) => /\{(id|name|code)\}$/.test(x.path))) {
    const res = await k.request(`/v1${o.path.replace(/\{(\w+)\}/, 'NOPE-404')}`, { method: o.method, json: o.method === 'PATCH' ? {} : undefined, headers: o.method === 'PATCH' ? { 'if-match': '"1"' } : {} });
    assert.equal(res.status, 404, o.key);
    conforms(o, res);
  }
  const existing = {
    '/products/{id}': 'delivery', '/work-items/{id}': 'ST-309', '/artifacts/{id}': 'AR-001', '/approvals/{id}': 'PP-031', '/handovers/{id}': 'HO-001', '/teammates/{id}': 'bo', '/settings/{name}': 'auth',
    '/themes/{id}': 'TH-001', '/value-streams/{id}': 'VS-001', '/portfolios/{id}': 'PF-002', '/goals/{id}': 'GOAL-001', '/initiatives/{id}': 'INIT-001', '/portfolio-epics/{id}': 'PEPIC-001',
  };
  for (const o of operations.filter((x) => x.method === 'PATCH')) {
    const url = `/v1${o.path.replace(/\{\w+\}/, existing[o.path])}`;
    const missing = await k.request(url, { method: 'PATCH', json: { note: 'x' } });
    assert.equal(missing.status, 428, o.key);
    conforms(o, missing);
    const stale = await k.request(url, { method: 'PATCH', json: { note: 'x' }, headers: { 'if-match': '"999"' } });
    assert.equal(stale.status, 409, o.key);
    conforms(o, stale);
  }
});
