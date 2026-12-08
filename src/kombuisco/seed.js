// The KombuisCo seed (K02 task 6): the settings of a new factory folder (kombuisco-application-architecture.md). There is no
// sample data (CHG-019): products, teammates and the Commons come from people using KombuisCo. Every record goes through
// the store, so each has revision 1 and an event in the day's log. The tests' sample story is a test fixture
// (test/fixtures/sample-story/kombuisco.js), handed in as `story`.
//
// Unknown facts stay [PLACEHOLDER] (CLAUDE.md): the model provider and data residency are open (D9).

/** The default settings rows ([rel, data]); `admins` are made Admin in access.yaml, or nobody could change it. */
export function defaultSettings({ admins = [] } = {}) {
  return [
    ['settings/factory.yaml', {
      edition: 'standard',
      instance_name: '[PLACEHOLDER]',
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
      google: { allowed_domains: [], client_id_ref: 'GOOGLE_AUTH_CLIENTID', client_secret_ref: 'GOOGLE_AUTH_SECRET', redirect_uris: [] },
      entra: { tenant_id_ref: 'AZURE_AD_TENANT_ID', client_id_ref: 'AZURE_AD_CLIENT_ID', client_secret_ref: 'AZURE_AD_SECRET' },
    }],
    ['settings/access.yaml', {
      roles: ['Product Owner', 'Architect', 'Engineer', 'Tester', 'DevOps', 'Approver', 'Security Lead', 'Admin'],
      // A teammate can never hold these (kombuisco-application-architecture.md, Teammates and services).
      never_for_teammates: ['Approver', 'Admin'],
      people: Object.fromEntries(admins.map((id) => [id, ['Admin']])),
      groups: {},
      // D11: the Security Lead is a person, named here.
      security_lead: '[PLACEHOLDER]',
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
      budgets: { factory_daily: 0, currency: 'USD' },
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
      workspace: '[PLACEHOLDER]',
      token_ref: 'BITBUCKET_API_TOKEN',
      write_token_ref: 'BITBUCKET_WRITE_API_TOKEN',
      // K03: the git sync service signs in to the factory API as service:bitbucket (POST /v1/auth/token).
      client_secret_ref: 'KOMBUISCO_SERVICE_BITBUCKET_SECRET',
      scopes: ['read', 'write'],
      owns: { factory: ['acceptance_criteria', 'approvals'], bitbucket: ['pull_request_state', 'build_status'] },
    }],
  ];
}

/**
 * Writes the seed into an empty factory folder through `store`: the default settings. Returns the paths written.
 * `story` is for tests only (test/fixtures/sample-story/kombuisco.js): it writes the folder in their place, from the same
 * default settings.
 */
export async function seedKombuisCo(store, { now = new Date().toISOString(), admins = [], story = null } = {}) {
  const rows = defaultSettings({ admins });
  if (story) return story(store, { now, settings: rows });
  const written = [];
  const opts = { actor: 'seed', source: 'seed' };
  for (const [rel, data] of rows) {
    await store.create(rel, data, null, opts);
    written.push(rel);
  }
  return written;
}
