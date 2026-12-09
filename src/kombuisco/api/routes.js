// The /v1 routes (R1.4). Every route here is in openapi.yaml with the same path and method (the contract test checks
// both ways). Handlers return `{ status, body, headers }` (or `{ problem }`); the server in ../server.js sends them.
// Lists answer from the index; a single record is read from its file, which is the truth (R4.2).
//
// Permissions are named abstractly (read, write, approve, deploy, security, hire, admin); the roles in
// settings/access.yaml give them (identity/roles.js, K03).
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Problem, PROBLEMS } from './problem.js';
import { readJson, readRaw, isMarkdown, ifMatchOf, etag, wantsMarkdown } from './http.js';
import { represent, summarize, applyPatch, markdownPatch, fieldsOf } from './records.js';
import { naturalCompare } from '../index/record-index.js';
import { slug } from '../store/paths.js';
import { invalid } from '../store/errors.js';
import { settingsId, settingsPath } from '../store/identity.js';
import { ROLES, AGENT_FORBIDDEN_ROLES, SERVICE_SCOPES } from '../identity/roles.js';
import { secretProblems } from '../identity/secrets.js';
import { registerApprovalRoutes } from '../approvals/routes.js';
import { STAGES, HIRE_STEPS, DEFAULT_REPLY_BUDGET, mayPost, nextHireStep, definitionProblems, isOwnerOrSelf } from '../teammates/rules.js';
import { TEMPLATES, templateOf } from '../teammates/catalogue.js';
import { registerPortfolioRoutes, writableProduct } from '../portfolio/routes.js';

export const WORK_TYPES = ['idea', 'epic', 'feature', 'story', 'task', 'defect'];
export const WORK_STATUSES = ['draft', 'in-progress', 'waiting-for-approval', 'approved', 'sent-back', 'done'];
const WORK_PREFIX = { idea: 'ID', epic: 'EP', feature: 'FT', story: 'ST', task: 'TK', defect: 'DEF' };
const UNDER_EPIC = { feature: 'features', story: 'stories', task: 'tasks' };
export const GATES = {
  'product-package': { prefix: 'PP', from: 'product', to: 'design' },
  'design-package': { prefix: 'DP', from: 'design', to: 'build' },
  'build-package': { prefix: 'BP', from: 'build', to: 'ops' },
  'go-live': { prefix: 'GL', from: 'ops', to: 'production' },
};
const ARTIFACT_PREFIX = { adr: 'ADR', 'test-case': 'TC' };
export const POST_KINDS = ['working-on', 'question', 'advice', 'proposal', 'decision', 'blocker', 'handover'];
export const CHANNEL_KINDS = ['work-item', 'studio', 'security'];
const NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;
const OPENAPI_FILE = fileURLToPath(new URL('./openapi.yaml', import.meta.url));

const created = (record, location) => ({ status: 201, body: represent(record), headers: { ETag: etag(record.revision), Location: location } });

export function registerRoutes(router, { store, index, ids, runs, clock, events, refuse, audit = () => {}, searchPeople = null }) {
  /** Who acted, for the event log: the id and whether a person, a teammate or a service (R5.3). */
  const by = (actor) => ({ actor: actor.id, actorKind: actor.kind });
  const stampNew = (actor) => {
    const at = clock.iso();
    return { created_at: at, created_by: actor.id, updated_at: at, updated_by: actor.id };
  };
  const stamp = (actor) => ({ updated_at: clock.iso(), updated_by: actor.id });

  // ---------- shared pieces ----------

  function entryOf(id, types, what = 'record') {
    const entry = index.get(id);
    if (!entry || (types && !types.includes(entry.type))) throw new Problem('not-found', `No ${what} ${id}.`);
    return entry;
  }

  async function readOne(req, entry) {
    if (wantsMarkdown(req)) {
      const text = await store.readText(entry.path);
      if (text == null) throw new Problem('not-found', `${entry.id} is no longer in the folder.`);
      const record = await store.read(entry.path);
      return { status: 200, text, type: entry.kind === 'yaml' ? 'application/yaml' : 'text/markdown', headers: { ETag: etag(record.revision) } };
    }
    const record = await store.read(entry.path);
    if (!record) throw new Problem('not-found', `${entry.id} is no longer in the folder.`);
    return { status: 200, body: represent(record), headers: { ETag: etag(record.revision) } };
  }

  /** Paging: `limit` (1 to 500, default 50) and an opaque `cursor` from the last page's `next_cursor`. */
  function page(query, entries, map = summarize) {
    const limit = Math.min(Math.max(Number(query.get('limit')) || 50, 1), 500);
    let offset = 0;
    const cursor = query.get('cursor');
    if (cursor) {
      offset = Number(Buffer.from(cursor, 'base64url').toString('utf8'));
      if (!Number.isInteger(offset) || offset < 0) throw new Problem('bad-request', 'That cursor is not one this API gave out.');
    }
    const items = entries.slice(offset, offset + limit).map(map);
    const next = offset + limit < entries.length ? Buffer.from(String(offset + limit)).toString('base64url') : null;
    return { status: 200, body: { items, total: entries.length, next_cursor: next } };
  }

  function filterOf(query, types) {
    const type = query.get('type');
    if (type && !types.includes(type)) throw new Problem('bad-request', `type must be one of ${types.join(', ')}.`);
    const status = query.get('status');
    return { types: type ? [type] : types, product: query.get('product') || null, epic: query.get('epic') || null, status: status || null };
  }

  function listOf(query, filter, sort) {
    const q = query.get('q');
    if (q) return index.query(q, filter, 5000);
    return index.list(sort ? { ...filter, sort } : filter);
  }

  async function patchOne({ req, actor, entry, locked, check, ignore = [], sent: alreadyRead }) {
    const ifMatch = ifMatchOf(req);
    // A markdown body is the whole record (K07.8); anything else is a JSON merge patch.
    const markdown = isMarkdown(req);
    const text = markdown ? await readRaw(req) : null;
    const sent = markdown ? null : alreadyRead !== undefined ? alreadyRead : await readJson(req);
    const record = await store.update(entry.path, (current) => {
      const raw = markdown ? markdownPatch(text, current) : sent;
      const patch = raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.fromEntries(Object.entries(raw).filter(([k]) => !ignore.includes(k))) : raw;
      const next = applyPatch(current, patch, { locked, stamp: stamp(actor) });
      check?.(next.data, current);
      return next;
    }, { ifMatch, ...by(actor), source: 'api' });
    return { status: 200, body: represent(record), headers: { ETag: etag(record.revision) } };
  }

  function requireText(input, field) {
    const v = input[field];
    if (typeof v !== 'string' || !v.trim()) throw invalid(`${field} is required.`, { field });
    return v.trim();
  }

  function oneOf(value, allowed, field) {
    if (value !== undefined && value !== null && !allowed.includes(value)) throw invalid(`${field} must be one of ${allowed.join(', ')}.`, { field });
    return value;
  }

  /** Approvers named on a work item must each hold the Approver role in settings/access.yaml (K05.1, R1.1). */
  function approversOf(list) {
    if (!Array.isArray(list) || list.some((p) => typeof p !== 'string')) throw invalid('approvers is a list of person ids.', { field: 'approvers' });
    const access = index.get(settingsId('access'))?.data ?? {};
    const people = access.people && typeof access.people === 'object' ? access.people : {};
    const bad = list.filter((p) => index.get(p)?.type === 'teammate' || !(Array.isArray(people[p]) && people[p].includes('Approver')));
    if (bad.length) throw invalid(`${bad.join(', ')} ${bad.length === 1 ? 'does not hold' : 'do not hold'} the Approver role, so ${bad.length === 1 ? 'it cannot approve' : 'they cannot approve'} (K05.1).`, { field: 'approvers' });
    return [...new Set(list)];
  }

  const productOf = (id) => {
    const p = index.get(String(id ?? ''));
    if (!p || p.type !== 'product') throw invalid(`product must name a product in the folder${id ? ` (there is no ${id})` : ''}.`, { field: 'product' });
    // K09, R5.4: a retired product's records are read-only.
    return writableProduct(index, p.id);
  };

  /** The folder an epic's children go in: the epic file's folder. */
  const epicDir = (epic) => epic.path.replace(/\/epic\.md$/, '');

  /** A work item's external keys, lower case: `external` (one key or a list) and its pull request's key (K07.2). */
  const externalKeys = (data) => [...(Array.isArray(data.external) ? data.external : data.external ? [data.external] : []), data.pull_request?.key]
    .filter((k) => typeof k === 'string' && k).map((k) => k.toLowerCase());

  const numberOf = (id) => /-(\d+)$/.exec(String(id))?.[1] ?? null;

  // ---------- the contract and its problem types (no sign-in) ----------

  router.add('GET', '/openapi.yaml', async () => ({ status: 200, text: await fs.readFile(OPENAPI_FILE, 'utf8'), type: 'application/yaml' }), { public: true });
  router.add('GET', '/problems', async () => ({
    status: 200,
    body: { items: Object.entries(PROBLEMS).map(([code, p]) => ({ type: `/v1/problems/${code}`, code, status: p.status, title: p.title, help: p.help })) },
  }), { public: true });
  router.add('GET', '/problems/{code}', async ({ params }) => {
    const p = PROBLEMS[params.code];
    if (!p) throw new Problem('not-found', `No problem type ${params.code}.`);
    return { status: 200, body: { type: `/v1/problems/${params.code}`, code: params.code, status: p.status, title: p.title, help: p.help } };
  }, { public: true });

  // ---------- products: the register is the portfolio layer's (K09, ../portfolio/routes.js) ----------

  const portfolio = registerPortfolioRoutes(router, {
    store, index, ids, clock, runs, audit,
    helpers: { page, listOf, entryOf, readOne, patchOne, requireText, oneOf, stampNew, stamp, by, created, approversOf },
  });

  // ---------- work items: ideas, epics, features, stories, tasks, defects ----------

  router.add('GET', '/work-items', async ({ query, actor }) => {
    // K07.2: `external` finds the record linked to a Jira key, a Bitbucket pull request or a Target Process card.
    // K07.6: `assignee` and `review` (open pull requests naming a reviewer) take `me` for the caller.
    const who = (name) => (name === 'me' ? actor.id : name);
    const external = query.get('external')?.trim().toLowerCase() || null;
    const assignee = query.get('assignee') ? who(query.get('assignee')) : null;
    const reviewer = query.get('review') ? who(query.get('review')) : null;
    const where = (external || assignee || reviewer) ? (e) => (!external || externalKeys(e.data).includes(external))
      && (!assignee || e.data.assignee === assignee)
      && (!reviewer || (e.data.pull_request?.state === 'open' && (e.data.pull_request.reviewers ?? []).includes(reviewer))) : null;
    return page(query, listOf(query, { ...filterOf(query, WORK_TYPES), where }));
  }, { permission: 'read' });
  router.add('POST', '/work-items', async ({ req, actor }) => {
    const input = await readJson(req);
    const type = oneOf(input.type, WORK_TYPES, 'type');
    if (!type) throw invalid(`type is required: one of ${WORK_TYPES.join(', ')}.`, { field: 'type' });
    const title = requireText(input, 'title');
    oneOf(input.status, WORK_STATUSES, 'status');
    const product = productOf(input.product);
    if (type === 'epic' && product.data.stage === 'sunset') throw invalid(`${product.data.title ?? product.id} is in Sunset: no new epics are made for it (K09).`, { field: 'product' });
    if (input.portfolio_epic != null) {
      // K09, R6.5: a product epic comes from a portfolio epic only once it is Implementing, and only for a product it touches.
      const pe = index.get(String(input.portfolio_epic));
      if (!pe || pe.type !== 'portfolio-epic') throw invalid(`portfolio_epic must name a portfolio epic (there is no ${input.portfolio_epic}).`, { field: 'portfolio_epic' });
      if (type !== 'epic') throw invalid('Only an epic comes from a portfolio epic.', { field: 'portfolio_epic' });
      if (!['implementing', 'done'].includes(pe.data.stage)) throw invalid(`${pe.id} is ${pe.data.stage}: its product epics are made once it is Implementing.`, { field: 'portfolio_epic' });
      if (!(pe.data.products ?? []).includes(product.id)) throw invalid(`${pe.id} does not touch ${product.data.title ?? product.id}.`, { field: 'portfolio_epic' });
    }
    let epic = null;
    if (UNDER_EPIC[type]) {
      epic = index.get(String(input.epic ?? ''));
      if (!epic || epic.type !== 'epic') throw invalid(`A ${type} belongs to an epic: epic must name one.`, { field: 'epic' });
      if (epic.product !== product.id) throw invalid(`${epic.id} is in ${epic.product}, not ${product.id}.`, { field: 'epic' });
    }
    if (type === 'task' && input.story) {
      const story = index.get(String(input.story));
      if (!story || story.type !== 'story' || story.epic !== epic.id) throw invalid(`story must name a story of ${epic.id}.`, { field: 'story' });
    }
    const id = await ids.next(WORK_PREFIX[type]);
    const name = `${id}-${slug(title)}`;
    const rel = type === 'epic' ? `products/${product.id}/epics/${name}/epic.md`
      : UNDER_EPIC[type] ? `${epicDir(epic)}/${UNDER_EPIC[type]}/${name}.md`
        : `products/${product.id}/${type === 'idea' ? 'ideas' : 'defects'}/${name}.md`;
    const approvers = approversOf(input.approvers ?? epic?.data.approvers ?? []);
    const assigned = input.assigned_approver ?? undefined;
    if (assigned !== undefined && !approvers.includes(assigned)) throw invalid('assigned_approver must be one of approvers (K05.1).', { field: 'assigned_approver' });
    const data = { id, type, title, status: input.status ?? 'draft', product: product.id, epic: epic?.id, ...fieldsOf(input, ['title', 'status', 'approvers', 'assigned_approver']), approvers, assigned_approver: assigned, ...stampNew(actor) };
    const record = await store.create(rel, data, input.body ?? '', by(actor));
    return created(record, `/v1/work-items/${id}`);
  }, { permission: 'write' });
  router.add('GET', '/work-items/{id}', async ({ req, params }) => readOne(req, entryOf(params.id, WORK_TYPES, 'work item')), { permission: 'read' });
  /** The record's entry, after K09's rule that a retired product's records are read-only (R5.4). */
  const writableEntry = (id, types, what) => {
    const entry = entryOf(id, types, what);
    if (entry.product) writableProduct(index, entry.product);
    return entry;
  };
  router.add('PATCH', '/work-items/{id}', async ({ req, params, actor }) => patchOne({
    req, actor, entry: writableEntry(params.id, WORK_TYPES, 'work item'),
    check: (data) => oneOf(data.status, WORK_STATUSES, 'status'),
  }), { permission: 'write' });

  // ---------- artifacts: PRDs, ADRs, designs, test cases ----------

  router.add('GET', '/artifacts', async ({ query }) => {
    const kind = query.get('kind');
    return page(query, listOf(query, { ...filterOf(query, ['artifact']), where: kind ? (e) => e.data.kind === kind : null }));
  }, { permission: 'read' });
  router.add('POST', '/artifacts', async ({ req, actor }) => {
    const input = await readJson(req);
    const kind = requireText(input, 'kind');
    if (!NAME.test(kind)) throw invalid('kind must be lower case letters, digits and dashes (prd, adr, design, test-case …).', { field: 'kind' });
    const title = requireText(input, 'title');
    const product = productOf(input.product);
    let epic = null;
    if (input.epic) {
      epic = index.get(String(input.epic));
      if (!epic || epic.type !== 'epic' || epic.product !== product.id) throw invalid(`epic must name an epic of ${product.id}.`, { field: 'epic' });
    }
    const id = await ids.next(ARTIFACT_PREFIX[kind] ?? 'AR');
    const rel = `${epic ? epicDir(epic) : `products/${product.id}`}/artifacts/${id}-${slug(title)}.md`;
    const record = await store.create(rel, { id, type: 'artifact', kind, title, status: input.status ?? 'draft', product: product.id, epic: epic?.id, ...fieldsOf(input, ['kind', 'title', 'status']), ...stampNew(actor) }, input.body ?? '', by(actor));
    return created(record, `/v1/artifacts/${id}`);
  }, { permission: 'write' });
  router.add('GET', '/artifacts/{id}', async ({ req, params }) => readOne(req, entryOf(params.id, ['artifact'], 'artifact')), { permission: 'read' });
  router.add('PATCH', '/artifacts/{id}', async ({ req, params, actor }) => patchOne({ req, actor, entry: writableEntry(params.id, ['artifact'], 'artifact'), locked: { kind: 'kind cannot be changed: make a new artifact.' } }), { permission: 'write' });

  // ---------- approvals: the four gates ----------

  router.add('POST', '/approvals', async ({ req, actor }) => {
    const input = await readJson(req);
    const gate = oneOf(input.gate, Object.keys(GATES), 'gate');
    if (!gate) throw invalid(`gate is required: one of ${Object.keys(GATES).join(', ')}.`, { field: 'gate' });
    const target = index.get(String(input.record ?? ''));
    if (!target || !target.product) throw invalid('record must name the work item the gate is for.', { field: 'record' });
    writableProduct(index, target.product);
    const n = numberOf(target.id);
    const id = n ? `${GATES[gate].prefix}-${n}` : await ids.next(GATES[gate].prefix);
    if (index.get(id)) throw new Problem('already-exists', `${target.id} already has its ${gate} gate, ${id}.`);
    // K09, R5.2: a work item that names no approvers is approved by its product's approvers for this gate.
    const named = Array.isArray(target.data.approvers) ? target.data.approvers : [];
    const approvers = named.length ? named : (portfolio.productGates(target.product)[gate] ?? []);
    const record = await store.create(`products/${target.product}/gates/${id}.md`, {
      id, type: 'gate', gate, title: input.title ?? `${gate} for ${target.id} ${target.title ?? ''}`.trim(), status: 'waiting-for-approval',
      record: target.id, product: target.product, epic: target.epic ?? undefined,
      route: { from: GATES[gate].from, to: GATES[gate].to }, requested_by: actor.id, requested_at: clock.iso(),
      target_hours: Number(input.target_hours) > 0 ? Number(input.target_hours) : 24,
      contents: Array.isArray(input.contents) ? input.contents : [], checks: [],
      votes: approvers.map((person) => ({ person, vote: null })),
      next_teammates: Array.isArray(input.next_teammates) ? input.next_teammates : [],
      ...stampNew(actor),
    }, input.body ?? '', by(actor));
    return created(record, `/v1/approvals/${id}`);
  }, { permission: 'write' });
  router.add('PATCH', '/approvals/{id}', async ({ req, params, actor, instance }) => {
    const entry = entryOf(params.id, ['gate'], 'approval');
    const sent = await readJson(req);
    // Approving is asked for by touching votes or status: who may approve is checked before anything else (K03-8),
    // so a teammate's attempt is refused and audited whatever else is wrong with it.
    if (sent && typeof sent === 'object' && ('votes' in sent || 'status' in sent) && !actor.can('approve')) {
      throw refuse(actor, 'approve', `Approving or sending back ${entry.id} needs the approve permission, which ${actor.kind === 'person' ? 'your roles do not give' : `a ${actor.kind} never has`}.`, instance, 'PATCH');
    }
    const reason = 'Votes are cast through POST /approvals/{id}/votes (K05), never by editing the gate.';
    return patchOne({ req, actor, entry, sent, locked: { votes: reason, status: reason, gate: 'gate cannot be changed.', record: 'record cannot be changed.' } });
  }, { permission: 'write' });

  // ---------- handovers ----------

  router.add('GET', '/handovers', async ({ query }) => page(query, listOf(query, filterOf(query, ['handover']))), { permission: 'read' });
  router.add('POST', '/handovers', async ({ req, actor }) => {
    const input = await readJson(req);
    const target = index.get(String(input.record ?? ''));
    if (!target || !target.product) throw invalid('record must name the work item being handed over.', { field: 'record' });
    writableProduct(index, target.product);
    const from = requireText(input, 'from');
    const to = requireText(input, 'to');
    const id = await ids.next('HO');
    const record = await store.create(`products/${target.product}/handovers/${id}.md`, {
      id, type: 'handover', title: input.title ?? `${target.id} from ${from} to ${to}`, status: input.status ?? 'draft',
      record: target.id, product: target.product, epic: target.epic ?? undefined, from, to, gate: input.gate ?? undefined,
      ...fieldsOf(input, ['title', 'status', 'record', 'from', 'to', 'gate']), ...stampNew(actor),
    }, input.body ?? '', by(actor));
    return created(record, `/v1/handovers/${id}`);
  }, { permission: 'write' });
  router.add('GET', '/handovers/{id}', async ({ req, params }) => readOne(req, entryOf(params.id, ['handover'], 'handover')), { permission: 'read' });
  router.add('PATCH', '/handovers/{id}', async ({ req, params, actor }) => patchOne({ req, actor, entry: writableEntry(params.id, ['handover'], 'handover') }), { permission: 'write' });

  // ---------- teammates: definitions in settings/teammates/<id>.yaml (K04.5, K04.7 to K04.9) ----------

  /** A teammate's roles: known ones only, and never Approver or Admin (R5.2). */
  function checkTeammateRoles(roles) {
    if (roles == null) return;
    if (!Array.isArray(roles) || roles.some((r) => typeof r !== 'string')) throw invalid('roles must be a list of role names.', { field: 'roles' });
    const unknown = roles.filter((r) => !ROLES.includes(r));
    if (unknown.length) throw invalid(`roles names ${unknown.join(', ')}, which ${unknown.length === 1 ? 'is not a role' : 'are not roles'}: ${ROLES.join(', ')}.`, { field: 'roles' });
    const forbidden = roles.filter((r) => AGENT_FORBIDDEN_ROLES.includes(r));
    if (forbidden.length) throw invalid(`A teammate can never be ${forbidden.join(' or ')}: agents propose, people decide.`, { field: 'roles' });
  }

  /** The rules of the registry (rules.js) and the roles, as one 422. An owner is a person, never a teammate (R4.3). */
  function checkDefinition(data) {
    const [problem] = definitionProblems(data, { owners: (name) => index.get(name)?.type !== 'teammate' });
    if (problem) throw invalid(problem.message, { field: problem.field });
    checkTeammateRoles(data.roles);
  }

  const hireStep = (step, actor, note = '', extra = {}) => ({ step, at: clock.iso(), by: actor.id, note, ...extra });

  router.add('GET', '/teammates', async ({ query }) => {
    const stage = query.get('stage');
    if (stage) oneOf(stage, STAGES, 'stage');
    return page(query, listOf(query, { types: ['teammate'], where: stage ? (e) => e.data.stage === stage : null }));
  }, { permission: 'commons' }); // CHG-020: the Commons shows who each teammate is and its stage, to everyone
  router.add('POST', '/teammates', async ({ req, actor }) => {
    const input = await readJson(req);
    const template = input.template != null ? templateOf(String(input.template)) : null;
    if (input.template != null && !template) throw invalid(`template must be one of the starting templates: ${TEMPLATES.map((t) => t.id).join(', ')}.`, { field: 'template' });
    const name = template && !input.name ? template.title : requireText(input, 'name');
    const id = input.id ?? slug(name, 32);
    if (!NAME.test(id)) throw invalid('id must be lower case letters, digits and dashes.', { field: 'id' });
    oneOf(input.stage, STAGES, 'stage');
    if (template && input.stage) throw invalid('A teammate hired from a template starts in onboarding: leave stage out.', { field: 'stage' });
    if (index.get(id)) throw new Problem('already-exists', `There is already a teammate ${id}.`);
    // Hired from a template (R7.1, R7.2): the template's defaults, the first hire step recorded, and onboarding.
    const defaults = template
      ? { template: template.id, studio: template.studio, job_title: template.title, roles: template.roles, model: template.model, stage: 'onboarding', hire_steps: [hireStep('template', actor, `Hired from the ${template.title} template.`)] }
      : { stage: input.stage ?? 'draft' };
    const data = { ...defaults, ...fieldsOf(input, ['name', 'stage', 'template', 'hire_steps']), id, name, ...stampNew(actor) };
    checkDefinition(data);
    const record = await store.create(`settings/teammates/${id}.yaml`, data, null, by(actor));
    return created(record, `/v1/teammates/${id}`);
  }, { permission: 'hire' });
  router.add('GET', '/teammates/{id}', async ({ req, params }) => readOne(req, entryOf(params.id, ['teammate'], 'teammate')), { permission: 'read' });
  router.add('PATCH', '/teammates/{id}', async ({ req, params, actor }) => patchOne({
    req, actor, entry: entryOf(params.id, ['teammate'], 'teammate'),
    locked: { hire_steps: 'hire steps are recorded by POST /teammates/{id}/hire-steps.', evaluation: 'the evaluation is recorded by the evaluate hire step.' },
    check: (data) => checkDefinition(data),
  }), { permission: 'hire' });

  /** The hire flow (R7.1): each step in order, recorded with who and when. Configure sets fields; evaluate records a result. */
  router.add('POST', '/teammates/{id}/hire-steps', async ({ req, params, actor }) => {
    const entry = entryOf(params.id, ['teammate'], 'teammate');
    const input = await readJson(req);
    const step = oneOf(input.step, HIRE_STEPS, 'step');
    if (!step) throw invalid(`step is required: one of ${HIRE_STEPS.join(', ')}.`, { field: 'step' });
    const note = typeof input.note === 'string' ? input.note.trim() : '';
    const record = await store.update(entry.path, (current) => {
      const data = { ...current.data };
      const done = (data.hire_steps ?? []).map((s) => s.step);
      if (step === 'evaluate') {
        // Evaluate may be run again until it passes: a failed evaluation is retried, after configure.
        if (!done.includes('configure')) throw invalid('The next hire step is configure, not evaluate.', { field: 'step' });
        if (data.evaluation?.status === 'passed') throw invalid(`${entry.id} has already passed its evaluation.`, { field: 'step' });
      } else {
        if (done.includes(step)) throw invalid(`The ${step} step is already recorded for ${entry.id}.`, { field: 'step' });
        const expected = nextHireStep(done);
        if (step !== expected) throw invalid(`The next hire step is ${expected ?? 'none: the hire is complete'}, not ${step}.`, { field: 'step' });
      }
      let extra = {};
      if (step === 'configure') {
        const set = input.set && typeof input.set === 'object' && !Array.isArray(input.set) ? input.set : {};
        const locked = ['id', 'hire_steps', 'evaluation', 'stage', 'name', 'created_at', 'created_by'].filter((k) => k in set);
        if (locked.length) throw invalid(`configure cannot set ${locked.join(', ')}.`, { field: 'set' });
        Object.assign(data, fieldsOf(set, []));
      } else if (step === 'evaluate') {
        if (!['passed', 'failed'].includes(input.result)) throw invalid('evaluate needs result: passed or failed.', { field: 'result' });
        const score = input.score == null ? null : Number(input.score);
        if (score !== null && !(score >= 0 && score <= 1)) throw invalid('score is between 0 and 1.', { field: 'score' });
        data.evaluation = { status: input.result, score, ran_at: clock.iso(), by: actor.id };
        if (data.stage !== 'active') data.stage = 'evaluation';
        extra = { result: input.result };
      } else if (step === 'activate') {
        if (data.evaluation?.status !== 'passed') throw invalid('A teammate is activated only after its evaluation has passed.', { field: 'step' });
        data.stage = 'active';
      }
      data.hire_steps = [...(data.hire_steps ?? []), hireStep(step, actor, note, extra)];
      checkDefinition(data);
      return { data: { ...data, ...stamp(actor) } };
    }, { ifMatch: ifMatchOf(req), ...by(actor), source: 'api' });
    return { status: 200, body: represent(record), headers: { ETag: etag(record.revision) } };
  }, { permission: 'hire' });

  // ---------- teammate memory: one markdown file per note, private to the teammate and its owner (K04.6, R5.1) ----------

  /** The teammate whose memory `actor` may read or write: itself, or its owner. Anyone else gets 404, not 403. */
  function memoryOwnerOf(actor, id) {
    const entry = index.get(id);
    if (!entry || entry.type !== 'teammate' || !isOwnerOrSelf(actor, entry.data)) throw new Problem('not-found', `No teammate ${id}.`);
    return entry;
  }

  router.add('GET', '/teammates/{id}/memory', async ({ query, params, actor }) => {
    const owner = memoryOwnerOf(actor, params.id);
    const newest = (a, b) => String(b.data.created_at ?? '').localeCompare(String(a.data.created_at ?? '')) || naturalCompare(b.id, a.id);
    return page(query, index.list({ types: ['memory'], where: (e) => e.data.teammate === owner.id, sort: newest }));
  }, { permission: 'read' });
  router.add('POST', '/teammates/{id}/memory', async ({ req, params, actor }) => {
    const owner = memoryOwnerOf(actor, params.id);
    const input = await readJson(req);
    const title = requireText(input, 'title');
    const body = requireText(input, 'body');
    const at = clock.iso();
    const id = await ids.next('MEM');
    let rel = `teammates/${owner.id}/memory/${at.slice(0, 10)}-${slug(title, 40) || id}.md`;
    for (let n = 2; index.at(rel) || (await store.readText(rel)) != null; n++) rel = `teammates/${owner.id}/memory/${at.slice(0, 10)}-${slug(title, 40)}-${n}.md`;
    const record = await store.create(rel, { id, type: 'memory', teammate: owner.id, title, source: typeof input.source === 'string' ? input.source : undefined, created_at: at, created_by: actor.id }, body, by(actor));
    return created(record, `/v1/teammates/${owner.id}/memory/${id}`);
  }, { permission: 'write' });
  router.add('GET', '/teammates/{id}/memory/{note}', async ({ req, params, actor }) => {
    const owner = memoryOwnerOf(actor, params.id);
    const note = index.get(params.note);
    if (!note || note.type !== 'memory' || note.data.teammate !== owner.id) throw new Problem('not-found', `No memory note ${params.note}.`);
    return readOne(req, note);
  }, { permission: 'read' });

  // ---------- runs ----------

  router.add('GET', '/runs', async ({ query }) => {
    const status = query.get('status');
    const record = query.get('record');
    const newest = (a, b) => String(b.data.requested_at ?? '').localeCompare(String(a.data.requested_at ?? '')) || naturalCompare(b.id, a.id);
    return page(query, index.list({ types: ['run'], status: status || null, where: record ? (e) => e.data.record === record : null, sort: newest }));
  }, { permission: 'read' });
  router.add('POST', '/runs', async ({ req, actor }) => {
    const input = await readJson(req);
    const kind = requireText(input, 'kind');
    if (!runs.kinds().includes(kind)) throw invalid(`There is no run of kind ${kind}. Kinds: ${runs.kinds().join(', ')}.`, { field: 'kind' });
    if (input.record && !index.get(String(input.record))) throw invalid(`record names nothing in the folder (${input.record}).`, { field: 'record' });
    const record = await runs.start({ kind, record: input.record ?? null, input: input.input ?? {}, actor: actor.id, actorKind: actor.kind });
    return { status: 202, body: represent(record), headers: { ETag: etag(record.revision), Location: `/v1/runs/${record.id}` } };
  }, { permission: 'write' });
  router.add('GET', '/runs/{id}', async ({ req, params }) => readOne(req, entryOf(params.id, ['run'], 'run')), { permission: 'read' });

  // ---------- the Commons: channels and posts ----------

  /** The first post of a thread: the one a reply chain leads back to (R2.3). */
  function threadRootOf(post) {
    let p = post;
    for (;;) {
      const next = p.data.reply_to ? index.get(String(p.data.reply_to)) : null;
      if (!next || next.type !== 'post') return p;
      p = next;
    }
  }
  /** The AI replies already posted in a thread: teammates' replies in this channel that belong to it (R3.2). */
  function aiRepliesIn(root, channelId) {
    return index.list({ types: ['post'], channel: channelId, where: (e) => e.data.author_kind === 'teammate' && e.data.reply_to != null }).filter((e) => threadRootOf(e).id === root.id).length;
  }

  /** A restricted channel (Security's, K04.1) is seen only by its members and Admins. Others get 404, not 403. */
  async function canSeeChannel(actor, channelId) {
    const channel = index.get(channelId);
    if (!channel || channel.type !== 'channel') return false;
    if (!channel.data.restricted) return true;
    if ((channel.data.members ?? []).includes(actor.id) || actor.can('admin')) return true;
    // The Security Lead sees every security channel (K03, the security permission); other restricted ones stay closed.
    return channel.data.kind === 'security' && actor.can('security');
  }
  async function channelOf(actor, id) {
    const entry = index.get(id);
    if (!entry || entry.type !== 'channel' || !(await canSeeChannel(actor, id))) throw new Problem('not-found', `No channel ${id}.`);
    return entry;
  }

  router.add('GET', '/commons/channels', async ({ query, actor }) => {
    const all = index.list({ types: ['channel'], where: query.get('kind') ? (e) => e.data.kind === query.get('kind') : null });
    const visible = [];
    for (const e of all) if (await canSeeChannel(actor, e.id)) visible.push(e);
    return page(query, visible);
  }, { permission: 'commons' });
  router.add('POST', '/commons/channels', async ({ req, actor }) => {
    const input = await readJson(req);
    const kind = oneOf(input.kind, CHANNEL_KINDS, 'kind');
    if (!kind) throw invalid(`kind is required: one of ${CHANNEL_KINDS.join(', ')}.`, { field: 'kind' });
    let id = input.id;
    let target = null;
    if (kind === 'work-item') {
      target = index.get(String(input.record ?? ''));
      if (!target || !WORK_TYPES.includes(target.type)) throw invalid('A work-item channel needs record: the work item it is for.', { field: 'record' });
      id ??= `${target.type}-${target.id}`;
    } else if (kind === 'studio') {
      id ??= `studio-${requireText(input, 'studio')}`;
    } else id ??= 'security';
    if (!/^[A-Za-z0-9][A-Za-z0-9-]{0,63}$/.test(id)) throw invalid('id must be letters, digits and dashes.', { field: 'id' });
    if (index.get(id)) throw new Problem('already-exists', `There is already a channel ${id}.`);
    const record = await store.create(`commons/channels/${id}/channel.md`, {
      id, type: 'channel', kind, title: input.title ?? (target ? `${target.id} ${target.title ?? ''}`.trim() : id),
      record: target?.id, product: target?.product ?? undefined, restricted: kind === 'security' ? true : Boolean(input.restricted),
      members: Array.isArray(input.members) ? input.members : (kind === 'security' ? [actor.id] : undefined),
      ...fieldsOf(input, ['kind', 'title', 'record', 'restricted', 'members', 'studio']), studio: input.studio ?? undefined, ...stampNew(actor),
    }, input.body ?? '', by(actor));
    return created(record, `/v1/commons/channels/${id}`);
  }, { permission: 'write' });
  router.add('GET', '/commons/channels/{id}', async ({ req, params, actor }) => readOne(req, await channelOf(actor, params.id)), { permission: 'commons' });

  // K07.4: the posts addressed to a person across every channel they may see, newest first, for notifications.
  // `notify=me` (or a person's id) matches the post's notify and mentions lists; `since` keeps the later ones.
  router.add('GET', '/commons/posts', async ({ query, actor }) => {
    const raw = query.get('notify');
    if (!raw) throw new Problem('bad-request', 'notify is required: me, or the id of the person the posts are addressed to.');
    const person = raw === 'me' ? actor.id : raw;
    if (person !== actor.id && !actor.can('admin')) throw new Problem('not-found', 'Only your own notifications can be read.');
    const since = query.get('since');
    if (since && Number.isNaN(Date.parse(since))) throw new Problem('bad-request', 'since is a date and time, ISO 8601.');
    const kind = query.get('kind');
    if (kind) oneOf(kind, POST_KINDS, 'kind');
    const newest = (a, b) => String(b.data.created_at ?? '').localeCompare(String(a.data.created_at ?? '')) || naturalCompare(b.id, a.id);
    const rows = index.list({
      types: ['post'],
      where: (e) => [...(e.data.notify ?? []), ...(e.data.mentions ?? [])].includes(person) && e.data.author !== person
        && (!since || String(e.data.created_at ?? '') > since) && (!kind || e.data.kind === kind),
      sort: newest,
    });
    const visible = [];
    for (const e of rows) if (await canSeeChannel(actor, e.channel)) visible.push(e);
    return page(query, visible);
  }, { permission: 'commons' });

  router.add('GET', '/commons/channels/{id}/posts', async ({ query, params, actor }) => {
    await channelOf(actor, params.id);
    const thread = query.get('thread');
    const oldest = (a, b) => String(a.data.created_at ?? '').localeCompare(String(b.data.created_at ?? '')) || naturalCompare(a.id, b.id);
    const filter = { types: ['post'], channel: params.id, where: thread ? (e) => e.id === thread || e.data.reply_to === thread : null };
    const result = page(query, query.get('q') ? index.query(query.get('q'), filter, 5000) : index.list({ ...filter, sort: oldest }));
    // A post is read for what it says: each one on the page comes with its body (BUG-003), which the index never holds.
    for (const item of result.body.items) item.body = (await store.read(item.path))?.body ?? '';
    return result;
  }, { permission: 'commons' });
  router.add('POST', '/commons/channels/{id}/posts', async ({ req, params, actor, instance }) => {
    // CHG-020: every person may post in the Commons; a teammate or a service still needs write.
    if (actor.kind !== 'person' && !actor.can('write')) {
      throw refuse(actor, 'write', `Posting in the Commons needs the write permission, which a ${actor.kind} with these roles does not have.`, instance, 'POST');
    }
    const channel = await channelOf(actor, params.id);
    const input = await readJson(req);
    const kind = oneOf(input.kind, POST_KINDS, 'kind');
    if (!kind) throw invalid(`kind is required: one of ${POST_KINDS.join(', ')}.`, { field: 'kind' });
    const body = requireText(input, 'body');
    // R3.3: a teammate in draft, paused or retired does not post to a live channel. Refused and audited.
    if (actor.kind === 'teammate') {
      const teammate = entryOf(actor.id, ['teammate'], 'teammate');
      if (!mayPost(teammate.data.stage)) {
        throw refuse(actor, 'write', `${teammate.id} is ${teammate.data.stage ?? 'draft'}, so it cannot post to a live channel (R3.3).`, instance, 'POST');
      }
    }
    if (input.send_back != null && typeof input.send_back !== 'boolean') throw invalid('send_back is true or false.', { field: 'send_back' });
    const sendBack = input.send_back === true;
    // R2.4: a send-back is a decision post with its reason as the body, and belongs to a work item's thread.
    if (sendBack && (kind !== 'decision' || !channel.data.record)) {
      throw invalid('A send-back is a decision post, with send_back: true and its reason as the body, in a work item\'s channel.', { field: 'send_back' });
    }
    let parent = null;
    let root = null;
    if (input.reply_to) {
      parent = index.get(String(input.reply_to));
      if (!parent || parent.type !== 'post' || parent.channel !== channel.id) throw invalid(`reply_to must name a post in ${channel.id}.`, { field: 'reply_to' });
      root = threadRootOf(parent);
    }
    // R3.2: each thread has an AI reply budget, set on its first post. A teammate's reply past it is refused and audited.
    if (actor.kind === 'teammate' && root) {
      const budget = Number(root.data.ai_reply_budget ?? DEFAULT_REPLY_BUDGET);
      const used = aiRepliesIn(root, channel.id);
      if (used >= budget) {
        audit({ action: 'commons.budget_spent', actor: actor.id, actor_kind: actor.kind, thread: root.id, used, budget, path: instance });
        throw new Problem('budget-spent', `The AI reply budget of ${root.id} is spent (${used} of ${budget}): a person must reply.`);
      }
    }
    // R3.1: a post notifies only the people and teammates it names, and the author of the post it replies to.
    const mentions = Array.isArray(input.mentions) ? input.mentions.map(String) : [];
    const notify = [...new Set([...mentions, ...(parent ? [parent.data.author] : [])])].filter((name) => name && name !== actor.id);
    const id = await ids.next('PO');
    const at = clock.iso();
    const base = `commons/channels/${channel.id}/${at.slice(0, 10)}-${at.slice(11, 13)}${at.slice(14, 16)}-${kind}`;
    let rel = `${base}.md`;
    for (let n = 2; index.at(rel) || (await store.readText(rel)) != null; n++) rel = `${base}-${n}.md`;
    const record = await store.create(rel, {
      id, type: 'post', kind, channel: channel.id, author: actor.id, author_kind: actor.kind, title: input.title ?? undefined,
      reply_to: input.reply_to ?? undefined, thread: root ? root.id : id,
      ...(root ? {} : { ai_reply_budget: DEFAULT_REPLY_BUDGET }),
      ...(sendBack ? { send_back: true } : {}),
      mentions: mentions.length ? mentions : undefined, notify: notify.length ? notify : undefined,
      record: channel.data.record ?? undefined, product: channel.product ?? undefined,
      created_at: at, created_by: actor.id,
    }, body, by(actor));
    return created(record, `/v1/commons/channels/${channel.id}/posts`);
  }, { permission: 'commons' });

  // ---------- settings (Admin only) ----------

  /**
   * What a settings file may hold (K03): secrets only by name (R6.1); in access.yaml, known roles, and
   * never_for_teammates still naming Approver and Admin; in an integration, scopes a service may hold.
   */
  function checkSettings(name, data) {
    const secrets = secretProblems(data);
    if (secrets.length) throw invalid(`${secrets[0].reason}. Settings name secrets; their values come from the environment or the Secrets Vault.`, { field: secrets[0].path });
    if (name === 'access') {
      const lists = [...Object.entries(data.people ?? {}).map(([k, v]) => [`people.${k}`, v]), ...Object.entries(data.groups ?? {}).map(([k, v]) => [`groups.${k}`, v])];
      for (const [field, roles] of lists) {
        if (!Array.isArray(roles)) throw invalid(`${field} must be a list of roles.`, { field });
        const unknown = roles.filter((r) => !ROLES.includes(r));
        if (unknown.length) throw invalid(`${field} names ${unknown.join(', ')}: the roles are ${ROLES.join(', ')}.`, { field });
        const teammate = field.startsWith('people.') && index.get(field.slice('people.'.length))?.type === 'teammate';
        if (teammate) throw invalid(`${field.slice('people.'.length)} is a teammate: its roles are in its own definition, and never Approver or Admin.`, { field });
      }
      const never = data.never_for_teammates ?? [];
      const missing = AGENT_FORBIDDEN_ROLES.filter((r) => !never.includes(r));
      if (missing.length) throw invalid(`never_for_teammates must keep ${missing.join(' and ')}: a teammate can never hold them.`, { field: 'never_for_teammates' });
    }
    if (name.startsWith('integrations.') && data.scopes != null) {
      const bad = (Array.isArray(data.scopes) ? data.scopes : [data.scopes]).filter((sc) => !SERVICE_SCOPES.includes(sc));
      if (bad.length) throw invalid(`An integration service can only be given ${SERVICE_SCOPES.join(' and ')}, not ${bad.join(', ')}.`, { field: 'scopes' });
    }
  }

  const settingsName = (entry) => entry.id.slice('settings:'.length);

  router.add('GET', '/settings', async ({ query }) => page(query, index.list({ types: ['settings'] }), (e) => ({ ...summarize(e), name: settingsName(e) })), { permission: 'admin' });
  router.add('GET', '/settings/{name}', async ({ req, params }) => {
    const entry = entryOf(settingsId(params.name), ['settings'], 'settings file');
    const out = await readOne(req, entry);
    if (out.body) out.body = { ...out.body, name: params.name };
    return out;
  }, { permission: 'admin' });
  router.add('PATCH', '/settings/{name}', async ({ req, params, actor }) => {
    const entry = entryOf(settingsId(params.name), ['settings'], 'settings file');
    if (entry.path !== settingsPath(params.name)) throw new Problem('not-found', `No settings file ${params.name}.`);
    // `name` is the representation's, not the file's: a client sending the record back may include it.
    const out = await patchOne({ req, actor, entry, ignore: ['name'], check: (data) => checkSettings(params.name, data) });
    out.body = { ...out.body, name: params.name };
    return out;
  }, { permission: 'admin' });

  // ---------- search, the index, the event stream ----------

  // K08: `types` (a comma-separated list) narrows the search like `type`; `groups` gives the best hits of each type,
  // best group first, for the frame's Ctrl K. People come from the host (searchPeople), as their own group.
  router.add('GET', '/search', async ({ query, actor }) => {
    const q = query.get('q');
    if (!q || !q.trim()) throw new Problem('bad-request', 'q is required: the words to search for.');
    const listed = [query.get('type'), ...String(query.get('types') ?? '').split(',')].map((t) => (t ?? '').trim()).filter(Boolean);
    const recordTypes = listed.filter((t) => t !== 'person');
    const hits = listed.length && !recordTypes.length ? [] : index.query(q, { types: recordTypes.length ? recordTypes : null, product: query.get('product') || null, epic: query.get('epic') || null, where: (e) => e.type !== 'settings' }, 5000);
    const visible = [];
    for (const h of hits) if (!h.channel || (await canSeeChannel(actor, h.channel))) visible.push(h);
    // K08: a record whose id is the whole query comes first, whatever BM25 makes of it (Ctrl K finds a record by its id).
    const exact = visible.findIndex((h) => h.id.toLowerCase() === q.trim().toLowerCase());
    if (exact > 0) visible.unshift(...visible.splice(exact, 1));
    const out = page(query, visible);
    const per = Math.min(Math.max(Number(query.get('per_group')) || 5, 1), 20);
    const groups = new Map();
    for (const h of visible) {
      if (!groups.has(h.type)) groups.set(h.type, { type: h.type, total: 0, items: [] });
      const g = groups.get(h.type);
      g.total += 1;
      if (g.items.length < per) g.items.push(summarize(h));
    }
    const wantPeople = typeof searchPeople === 'function' && (!listed.length || listed.includes('person')) && !query.get('product') && !query.get('epic');
    const people = wantPeople ? ((await searchPeople(q).catch(() => [])) ?? []) : [];
    const all = [...groups.values()];
    if (people.length) all.unshift({ type: 'person', total: people.length, items: people.slice(0, per).map((p) => ({ id: p.id, type: 'person', title: p.name, name: p.name, work_role: p.workRole ?? null })) });
    out.body.groups = all;
    return out;
  }, { permission: 'read' });
  // K08: any record by its id, for the record page (R3.2), whatever its type: settings are the Admin's (GET /settings),
  // and a post or channel in a restricted channel is found only by those who may see it.
  async function anyRecord(actor, id) {
    const entry = index.get(id);
    if (!entry || entry.type === 'settings' || (entry.channel && !(await canSeeChannel(actor, entry.channel)))) throw new Problem('not-found', `No record ${id}.`);
    return entry;
  }
  router.add('GET', '/records/{id}', async ({ req, params, actor }) => readOne(req, await anyRecord(actor, params.id)), { permission: 'read' });
  // Its activity tab: the events of the log about it, newest first (`limit` 1 to 200, default 50; the last 90 days).
  router.add('GET', '/records/{id}/activity', async ({ query, params, actor }) => {
    const entry = await anyRecord(actor, params.id);
    const limit = Math.min(Math.max(Number(query.get('limit')) || 50, 1), 200);
    const oldest = new Date(Date.parse(clock.iso()) - 90 * 86_400_000).toISOString().slice(0, 10);
    const items = [];
    for (const day of (await events.days()).filter((d) => d >= oldest).reverse()) {
      for (const e of (await events.readDay(day)).reverse()) {
        if (e.record === entry.id || (e.path && e.path === entry.path)) items.push(e);
        if (items.length >= limit) break;
      }
      if (items.length >= limit) break;
    }
    return { status: 200, body: { items } };
  }, { permission: 'read' });
  router.add('GET', '/index', async () => ({ status: 200, body: index.stats() }), { permission: 'read' });
  router.add('POST', '/index/rebuild', async ({ actor }) => {
    const before = index.size;
    const stats = await index.build();
    await events.append({ type: 'index.rebuilt', actor: actor.id, actor_kind: actor.kind, source: 'api', detail: { before, after: stats.records } });
    return { status: 200, body: stats };
  }, { permission: 'admin' });

  registerApprovalRoutes(router, {
    store, index, ids, clock, refuse, audit,
    // K09: a decided go/no-go moves its portfolio epic (or keeps it where it is, with the reason).
    follow: { 'go-no-go': portfolio.followDecision },
    helpers: { page, listOf, filterOf, entryOf, readOne, oneOf, represent, stampNew, by, stamp, created },
  });

  return { canSeeChannel };
}
