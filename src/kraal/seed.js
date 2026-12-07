// The Kraal seed (K02 task 6): the folder layout of kraal-application-architecture.md. The settings files are always
// written; the sample content follows the Acme Retail seed story (PRD-031 Same-day delivery slots, here the epic
// EP-031) and the seed's people, and is left out of a blank data folder. Every record goes through the store, so each
// has revision 1 and an event in the day's log.
//
// Unknown facts stay [PLACEHOLDER] (CLAUDE.md): the model provider and data residency are open (D9).

import { NAMED, TEMPLATES, templateOf } from './teammates/catalogue.js';

const day = (now) => now.slice(0, 10);

function settings({ content, admins = [] }) {
  return [
    ['settings/factory.yaml', {
      edition: 'standard',
      instance_name: content ? 'Acme Retail factory' : '[PLACEHOLDER]',
      folder: { products: 'products', commons: 'commons', runs: 'runs', events: 'events' },
      note: 'The factory folder is the only store (APP-1). Settings are YAML; every other record is markdown with front matter.',
    }],
    ['settings/auth.yaml', {
      edition: 'standard',
      provider: 'google',
      // D4: Google first, local sign-in alongside it at first, Entra later (K03).
      local_sign_in: true,
      // K03: a factory token lasts this many minutes; a session (its refresh token) this many days.
      token_minutes: 15,
      refresh_days: 7,
      // R1.2: only these Google Workspace domains are admitted (the hd claim); an empty list admits nobody.
      google: { allowed_domains: content ? ['acme.example'] : [], client_id_ref: 'GOOGLE_AUTH_CLIENTID', client_secret_ref: 'GOOGLE_AUTH_SECRET', redirect_uris: [] },
      entra: { tenant_id_ref: 'AZURE_AD_TENANT_ID', client_id_ref: 'AZURE_AD_CLIENT_ID', client_secret_ref: 'AZURE_AD_SECRET' },
    }],
    ['settings/access.yaml', {
      roles: ['Product Owner', 'Architect', 'Engineer', 'Tester', 'DevOps', 'Approver', 'Security Lead', 'Admin'],
      // A teammate can never hold these (kraal-application-architecture.md, Teammates and services).
      never_for_teammates: ['Approver', 'Admin'],
      people: {
        ...(content ? {
          'lerato-m': ['Product Owner', 'Approver'],
          'naledi-k': ['Product Owner'],
          'priya-s': ['Engineer'],
          stevie: ['Admin', 'Approver'],
          'thabo-n': ['Architect', 'Approver'],
          // D11: Jeff Jefferson is the Security Lead, and an Approver (K05). A blank folder names no one.
          'jeff-jefferson': ['Security Lead', 'Approver'],
        } : Object.fromEntries(admins.map((id) => [id, ['Admin']]))),
      },
      groups: {},
      // D11: the Security Lead is a person: Jeff Jefferson.
      security_lead: content ? 'jeff-jefferson' : '[PLACEHOLDER]',
    }],
    ['settings/models.yaml', {
      // D9: the provider and data residency are still open.
      provider: '[PLACEHOLDER]',
      tiers: {
        haiku: { route: '[PLACEHOLDER]', use: 'quick checks, routing, summaries' },
        sonnet: { route: '[PLACEHOLDER]', use: 'drafting, coding, reviews' },
        opus: { route: '[PLACEHOLDER]', use: 'architecture, security, escalations' },
      },
      escalation: { from: 'sonnet', to: 'opus', when: 'a check fails twice or a teammate asks' },
      budgets: { factory_daily: content ? 60 : 0, currency: 'USD' },
    }],
    ['settings/quality-gates.yaml', {
      gates: {
        'product-package': { route: { from: 'product', to: 'design' }, target_hours: 24, checks: [
          { name: 'PRD complete with goals and non-goals', must_pass: true },
          { name: 'Every story has acceptance criteria', must_pass: true },
          { name: 'UX flows and prototype attached', must_pass: false },
          { name: 'Accessibility review: no open AA issues', must_pass: true },
        ] },
        'design-package': { route: { from: 'design', to: 'build' }, target_hours: 24, checks: [
          { name: 'Every story has a technical design', must_pass: true },
          { name: 'Architecture decisions accepted', must_pass: true },
          { name: 'Threat model accepted', must_pass: true },
        ] },
        'build-package': { route: { from: 'build', to: 'ops' }, target_hours: 24, checks: [
          { name: 'Every required test passes', must_pass: true },
          { name: 'No Critical security finding open', must_pass: true },
        ] },
        'go-live': { route: { from: 'ops', to: 'production' }, target_hours: 8, approvals_needed: 2, checks: [
          { name: 'Rollback tested', must_pass: true },
          { name: 'No Critical security finding open', must_pass: true },
        ] },
      },
    }],
    ['settings/integrations/bitbucket.yaml', {
      // D5: the only sync is with git, for the code changes the factory makes.
      workspace: content ? 'acme' : '[PLACEHOLDER]',
      token_ref: 'BITBUCKET_API_TOKEN',
      write_token_ref: 'BITBUCKET_WRITE_API_TOKEN',
      // K03: the git sync service signs in to the factory API as service:bitbucket (POST /v1/auth/token).
      client_secret_ref: 'KRAAL_SERVICE_BITBUCKET_SECRET',
      scopes: ['read', 'write'],
      owns: { factory: ['acceptance_criteria', 'approvals'], bitbucket: ['pull_request_state', 'build_status'] },
    }],
  ];
}

// K04.8 and K03: the sixteen starting teammates, each filling one catalogue template (src/kraal/teammates/catalogue.js).
// The nine named teammates of the design are active, with their hire steps recorded and their evaluation passed; the
// other seven are drafts for the owner to hire. Roles never include Approver or Admin (K03-6).
const NAMED_DETAIL = {
  ada: { job_title: 'Product writer', avatar: { ground: 'peach', hair: 'long' }, skills: ['prd-drafting', 'rice-scoring', 'feedback-highlights'], roles: ['Product Owner'] },
  juno: { job_title: 'UX Lead', avatar: { ground: 'lilac', hair: 'bun' }, skills: ['user-flows', 'html-prototypes', 'accessibility-review'], roles: ['Product Owner'] },
  rafa: { job_title: 'Solution architect', avatar: { ground: 'sky', hair: 'sweep' }, skills: ['solution-architecture', 'adr-drafting'], roles: ['Architect'] },
  mira: { job_title: 'Business analyst', avatar: { ground: 'sage', hair: 'long' }, skills: ['functional-analysis', 'stories-from-requirements'], roles: ['Architect'] },
  bo: { job_title: 'Coding teammate', avatar: { ground: 'mint', hair: 'crop' }, skills: ['contract-first-apis', 'tests-from-ac', 'small-prs'], roles: ['Engineer'] },
  tess: { job_title: 'Test Lead', avatar: { ground: 'butter', hair: 'bun' }, skills: ['test-analysis', 'coverage-gaps'], roles: ['Tester'] },
  otto: { job_title: 'Release Engineer', avatar: { ground: 'sand', hair: 'antenna' }, skills: ['rollouts', 'runbooks'], roles: ['DevOps'] },
  sable: { job_title: 'Security Tester', avatar: { ground: 'rose', hair: 'sweep' }, skills: ['threat-models', 'owasp-review'], roles: ['Security Lead'] },
  kit: { job_title: 'Code Reviewer', avatar: { ground: 'lilac', hair: 'crop' }, skills: ['review-checklists', 'design-drift'], roles: ['Engineer'] },
};
const UNNAMED_OWNER = {
  'discovery-analyst': 'lerato-m', 'release-narrator': 'naledi-k', 'contract-designer': 'thabo-n', 'tech-lead': 'priya-s',
  'infra-engineer': 'stevie', 'pipeline-engineer': 'priya-s', 'sre-agent': 'stevie',
};
const TEAMMATES = NAMED.map((n) => {
  const t = templateOf(n.template);
  const d = NAMED_DETAIL[n.id];
  const steps = ['template', 'configure', 'evaluate', 'activate'];
  return {
    id: n.id, name: n.name, template: t.id, job_title: d.job_title, studio: t.studio, roles: d.roles, owner: n.owner,
    model: t.model, budget: { daily: 8, monthly: 160 }, avatar: d.avatar, skills: d.skills, stage: 'active',
    evaluation: { status: 'passed', score: 0.9, ran_at: null, by: 'stevie' },
    hire_steps: steps.map((step) => ({ step, at: null, by: 'stevie', note: '' })),
  };
});
for (const t of TEMPLATES) {
  if (NAMED.some((n) => n.template === t.id)) continue;
  TEAMMATES.push({
    id: t.id, name: t.title, template: t.id, job_title: t.title, studio: t.studio, roles: t.roles, owner: UNNAMED_OWNER[t.id],
    model: t.model, budget: { daily: 8, monthly: 160 }, avatar: { ground: 'sand', hair: 'crop' }, skills: [], stage: 'draft', hire_steps: [],
  });
}


/** A seed row with extra front matter fields. */
const linked = ([rel, data, body], extra) => [rel, { ...data, ...extra }, body];

function sample(now) {
  const at = now;
  const by = (who) => ({ created_at: at, created_by: who, updated_at: at, updated_by: who });
  const P = 'products/delivery';
  const E = `${P}/epics/EP-031-same-day-delivery-slots`;
  const story = (id, title, ac) => [`${E}/stories/${id}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '')}.md`,
    { id, type: 'story', title, status: 'draft', product: 'delivery', epic: 'EP-031', feature: 'FT-118', ...by('ada') },
    `## Acceptance criteria\n\n${ac.map((a) => `- ${a}`).join('\n')}\n`];
  return [
    [`${P}/product.md`, { id: 'delivery', type: 'product', title: 'Delivery', status: 'active', owner: 'lerato-m', ...by('lerato-m') },
      '# Delivery\n\nHow Acme Retail gets orders to shoppers: delivery options at checkout, slots, drivers and tracking.\n'],
    [`${P}/ideas/ID-077-let-shoppers-pick-a-delivery-slot.md`, { id: 'ID-077', type: 'idea', title: 'Let shoppers pick a delivery slot at checkout', status: 'approved', product: 'delivery', promoted_to: 'EP-031', ...by('naledi-k') },
      'Shoppers ask for a time, not a day. 41 feedback notes this quarter mention "slot" or "time window".\n'],
    [`${P}/ideas/ID-081-show-slot-availability-on-product-pages.md`, { id: 'ID-081', type: 'idea', title: 'Show slot availability on product pages', status: 'draft', product: 'delivery', ...by('naledi-k') }, ''],
    [`${P}/ideas/ID-090-text-the-driver-arrival-window.md`, { id: 'ID-090', type: 'idea', title: 'Text the driver\'s arrival window', status: 'draft', product: 'delivery', ...by('lerato-m') }, ''],
    [`${E}/epic.md`, {
      id: 'EP-031', type: 'epic', title: 'Same-day delivery slots', status: 'waiting-for-approval', studio: 'product', gate: 'product-package',
      product: 'delivery', owner: 'lerato-m', approvers: ['lerato-m', 'stevie'], goal: 'O2', teammates: ['ada', 'juno'],
      cost: { spent: 4.18, budget: 15 }, links: { from: ['ID-077'], to: [] }, ...by('lerato-m'),
    }, '# PRD-031 Same-day delivery slots\n\n## Goal\n\nA shopper who orders before 12:00 picks a two-hour slot for delivery the same day.\n\n## Non-goals\n\n- Next-day slots (already live).\n- Driver routing.\n'],
    [`${E}/features/FT-118-slot-picker-at-checkout.md`, { id: 'FT-118', type: 'feature', title: 'Slot picker at checkout', status: 'draft', product: 'delivery', epic: 'EP-031', ...by('ada') }, ''],
    story('ST-309', 'See the slots left today', ['Given it is before 12:00, the checkout shows today\'s two-hour slots with places left', 'A full slot shows as full and cannot be picked']),
    story('ST-310', 'Hold a slot while paying', ['A picked slot is held for 10 minutes', 'The hold is released when payment fails']),
    // K07.2: ST-311 is linked to its Jira issue, so the side panel finds it from the issue page.
    linked(story('ST-311', 'Pick a slot at checkout', ['The shopper can pick any open slot', 'The order confirmation names the slot']), { external: ['DEL-311'] }),
    story('ST-312', 'Change the slot after ordering', ['The shopper can move to another open slot until 2 hours before it starts']),
    [`${E}/tasks/TK-117-slot-api-contract.md`, { id: 'TK-117', type: 'task', title: 'Slot API contract', status: 'done', product: 'delivery', epic: 'EP-031', story: 'ST-311', assignee: 'bo', ...by('priya-s') }, ''],
    [`${E}/tasks/TK-118-slot-picker-component.md`, {
      id: 'TK-118', type: 'task', title: 'Slot picker component', status: 'in-progress', product: 'delivery', epic: 'EP-031', story: 'ST-311', assignee: 'bo',
      // K07.6: Bo's pull request, waiting for two people's review (Kraal never merges it, D10).
      pull_request: { key: 'bitbucket:acme/checkout-web#42', url: 'https://bitbucket.org/acme/checkout-web/pull-requests/42', title: 'TK-118 Slot picker component', state: 'open', author: 'bo', reviewers: ['priya-s', 'stevie'] },
      ...by('priya-s'),
    }, ''],
    [`${E}/tasks/TK-119-slot-hold-in-the-order-service.md`, { id: 'TK-119', type: 'task', title: 'Slot hold in the order service', status: 'draft', product: 'delivery', epic: 'EP-031', story: 'ST-310', ...by('priya-s') }, ''],
    [`${E}/tasks/TK-120-tests-from-the-acceptance-criteria.md`, { id: 'TK-120', type: 'task', title: 'Tests from the acceptance criteria', status: 'draft', product: 'delivery', epic: 'EP-031', story: 'ST-311', assignee: 'tess', ...by('priya-s') }, ''],
    [`${E}/artifacts/AR-001-prd-same-day-delivery-slots.md`, { id: 'AR-001', type: 'artifact', kind: 'prd', title: 'PRD-031 Same-day delivery slots', status: 'approved', product: 'delivery', epic: 'EP-031', ...by('ada') },
      'The full PRD lives in the epic (epic.md). This artifact records its approval for the product package.\n'],
    [`${E}/artifacts/AR-002-technical-design-slot-picker-and-hold.md`, { id: 'AR-002', type: 'artifact', kind: 'design', title: 'Technical design: slot picker and hold', status: 'draft', product: 'delivery', epic: 'EP-031', stories: ['ST-310', 'ST-311'], ...by('rafa') },
      '## Slot picker\n\nThe checkout reads `GET /slots?date=today` (TK-117) and shows each two-hour slot with its places left.\n\n## Hold\n\nPicking a slot holds it for 10 minutes in the order service (ADR-020).\n'],
    [`${E}/artifacts/ADR-020-hold-slots-in-the-order-service.md`, { id: 'ADR-020', type: 'artifact', kind: 'adr', title: 'Hold slots in the order service, not a cache', status: 'proposed', product: 'delivery', epic: 'EP-031', ...by('rafa') },
      '## Context\n\nA slot hold must survive a restart of the checkout.\n\n## Decision\n\nProposed: the order service holds slots in its own table.\n'],
    [`${P}/defects/DEF-061-slot-count-wrong-after-midnight.md`, { id: 'DEF-061', type: 'defect', title: 'Slot count wrong after midnight', status: 'draft', product: 'delivery', severity: 'high', ...by('priya-s') }, ''],
    [`${P}/gates/PP-031.md`, {
      id: 'PP-031', type: 'gate', gate: 'product-package', title: 'Approve the product package for PRD-031 Same-day delivery slots', status: 'waiting-for-approval',
      record: 'EP-031', product: 'delivery', epic: 'EP-031', route: { from: 'product', to: 'design' }, requested_by: 'lerato-m', requested_at: at, target_hours: 24,
      contents: [{ ref: 'AR-001', status: 'approved' }, { ref: 'stories', count: 4, status: 'ready' }],
      checks: [
        { name: 'PRD complete with goals and non-goals', must_pass: true, passed: true, reason: 'All sections filled' },
        { name: 'Every story has acceptance criteria', must_pass: true, passed: true, reason: '4 of 4 stories' },
        { name: 'Accessibility review: no open AA issues', must_pass: true, passed: true },
      ],
      votes: [{ person: 'lerato-m', vote: 'approve', at }, { person: 'stevie', vote: null }],
      next_teammates: ['rafa', 'mira'], ...by('lerato-m'),
    }, ''],
    ['commons/channels/epic-EP-031/channel.md', { id: 'epic-EP-031', type: 'channel', kind: 'work-item', title: 'EP-031 Same-day delivery slots', record: 'EP-031', product: 'delivery', restricted: false, ...by('lerato-m') }, ''],
    [`commons/channels/epic-EP-031/${day(at)}-0931-working-on.md`, { id: 'PO-001', type: 'post', kind: 'working-on', channel: 'epic-EP-031', author: 'ada', record: 'EP-031', product: 'delivery', created_at: at, created_by: 'ada' },
      'Drafting the acceptance criteria for ST-309 to ST-312 from the PRD.\n'],
    [`commons/channels/epic-EP-031/${day(at)}-1012-question.md`, { id: 'PO-002', type: 'post', kind: 'question', channel: 'epic-EP-031', author: 'bo', mentions: ['naledi-k'], record: 'EP-031', product: 'delivery', created_at: at, created_by: 'bo' },
      'Should a held slot count as taken for other shoppers, or only once the order is paid?\n'],
    [`commons/channels/epic-EP-031/${day(at)}-1040-decision.md`, { id: 'PO-003', type: 'post', kind: 'decision', channel: 'epic-EP-031', author: 'naledi-k', reply_to: 'PO-002', record: 'EP-031', product: 'delivery', created_at: at, created_by: 'naledi-k' },
      'Held counts as taken, for 10 minutes. Added to ST-310.\n'],
    ['commons/channels/studio-build/channel.md', { id: 'studio-build', type: 'channel', kind: 'studio', studio: 'build', title: 'Build studio', restricted: false, ...by('priya-s') }, ''],
    ['commons/channels/security/channel.md', { id: 'security', type: 'channel', kind: 'security', title: 'Security findings', restricted: true, members: ['stevie'], ...by('stevie') },
      'Findings stay here until they are fixed (K04.1).\n'],
    [`teammates/ada/memory/${day(at)}-slot-terms.md`, { id: 'MEM-001', type: 'memory', teammate: 'ada', title: 'Slot terms', created_at: at, created_by: 'ada' },
      'Acme says "slot" for a two-hour delivery window and "hold" for a slot kept while paying.\n'],
    ['integrations/bitbucket/links.md', { type: 'links', system: 'bitbucket' }, 'Factory id to Bitbucket key, and the last revision synced on each side. Empty until the factory opens its first pull request.\n'],
  ];
}

/** Writes the seed into an empty factory folder through `store`. Returns the paths written. */
export async function seedKraal(store, { content = true, now = new Date().toISOString(), admins = [] } = {}) {
  const written = [];
  const opts = { actor: 'seed', source: 'seed' };
  for (const [rel, data] of settings({ content, admins })) {
    await store.create(rel, data, null, opts);
    written.push(rel);
  }
  if (!content) return written;
  for (const t of TEAMMATES) {
    const rel = `settings/teammates/${t.id}.yaml`;
    const evaluation = t.evaluation && { ...t.evaluation, ran_at: now };
    const hire_steps = t.hire_steps.map((h) => ({ ...h, at: now }));
    await store.create(rel, { ...t, ...(evaluation ? { evaluation } : {}), hire_steps, template: t.template }, null, opts);
    written.push(rel);
  }
  // K04.11: the mapping of the named teammates to the catalogue templates, for the owner to confirm (README beside them).
  const rows = NAMED.map((n) => `| ${n.name} | ${n.id} | ${templateOf(n.template).title} | ${n.owner} | ${n.confirmed ? 'confirmed' : 'to confirm'} |`);
  const mapping = ['# Teammates', '', 'The sixteen starting teammates are the registry entries here, one YAML definition each. The named teammates of the design fill these templates:', '', '| Named | Id | Template | Owner | Mapping |', '| --- | --- | --- | --- | --- |', ...rows, '', 'Mapping marked "to confirm" is an assumption where the design does not say; the owner confirms it.', ''].join('\n');
  await store.create('settings/teammates/README.md', { id: 'teammates-mapping', type: 'mapping', title: 'Named teammates and their templates' }, mapping, opts);
  written.push('settings/teammates/README.md');
  for (const [rel, data, body] of sample(now)) {
    await store.create(rel, data, body, opts);
    written.push(rel);
  }
  return written;
}
