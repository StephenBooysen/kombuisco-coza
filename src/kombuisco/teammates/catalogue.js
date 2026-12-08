// The starting set (K04.8, R6): the sixteen catalogue agents of kombuisco-architecture.md, four per studio, as templates
// a teammate is hired from. Each template gives the id the registry uses for a teammate hired from it. KombuisCo hires
// none by itself (CHG-019): the starting set of the tests' sample story is in test/fixtures/sample-story/kombuisco.js.

export const TEMPLATES = Object.freeze([
  { id: 'discovery-analyst', title: 'Discovery Analyst', studio: 'product', roles: ['Product Owner'], model: { default: 'sonnet' }, does: 'Synthesises user research, market input and feedback into problem statements' },
  { id: 'product-writer', title: 'Product Writer', studio: 'product', roles: ['Product Owner'], model: { default: 'sonnet', escalate_to: 'opus' }, does: 'Drafts PRDs, epics, stories and acceptance criteria' },
  { id: 'backlog-planner', title: 'Backlog Planner', studio: 'product', roles: ['Product Owner'], model: { default: 'sonnet' }, does: 'Splits, sizes and orders stories; flags dependencies' },
  { id: 'release-narrator', title: 'Release Narrator', studio: 'product', roles: ['Product Owner'], model: { default: 'haiku', escalate_to: 'sonnet' }, does: 'Writes release notes and stakeholder updates from shipped artifacts' },
  { id: 'ux-designer', title: 'UX Designer', studio: 'product', roles: ['Product Owner'], model: { default: 'sonnet', escalate_to: 'opus' }, does: 'Produces user flows, wireframes and HTML prototypes against the design system' },
  { id: 'solution-architect', title: 'Solution Architect', studio: 'design', roles: ['Architect'], model: { default: 'opus' }, does: 'Proposes solution options, C4 diagrams and ADRs' },
  { id: 'contract-designer', title: 'Contract Designer', studio: 'design', roles: ['Architect'], model: { default: 'sonnet' }, does: 'Writes OpenAPI and AsyncAPI contracts and data models' },
  { id: 'security-reviewer', title: 'Security Reviewer', studio: 'design', roles: ['Security Lead'], model: { default: 'opus' }, does: 'Builds the threat model and checks designs against NFRs' },
  { id: 'tech-lead', title: 'Tech Lead', studio: 'build', roles: ['Architect'], model: { default: 'sonnet', escalate_to: 'opus' }, does: 'Breaks the approved design into tasks with clear done criteria' },
  { id: 'coder', title: 'Coder', studio: 'build', roles: ['Engineer'], model: { default: 'sonnet', escalate_to: 'opus' }, does: 'Implements each task in a sandbox and opens a pull request' },
  { id: 'code-reviewer', title: 'Code Reviewer', studio: 'build', roles: ['Engineer'], model: { default: 'sonnet' }, does: 'Reviews pull requests for correctness, standards and design drift; sends findings back to the Coder' },
  { id: 'test-engineer', title: 'Test Engineer', studio: 'build', roles: ['Tester'], model: { default: 'haiku', escalate_to: 'sonnet' }, does: 'Generates and runs unit, integration and end-to-end tests; fixes CI failures' },
  { id: 'infra-engineer', title: 'Infra Engineer', studio: 'ops', roles: ['DevOps'], model: { default: 'sonnet' }, does: 'Writes and plans infrastructure as code' },
  { id: 'pipeline-engineer', title: 'Pipeline Engineer', studio: 'ops', roles: ['DevOps'], model: { default: 'sonnet' }, does: 'Generates and maintains CI/CD pipelines' },
  { id: 'release-manager', title: 'Release Manager', studio: 'ops', roles: ['DevOps'], model: { default: 'sonnet' }, does: 'Runs staged rollouts and rollbacks' },
  { id: 'sre-agent', title: 'SRE Agent', studio: 'ops', roles: ['DevOps'], model: { default: 'sonnet', escalate_to: 'opus' }, does: 'Watches telemetry, triages incidents, drafts runbooks and post-mortems' },
]);

/** The template with this id, or null. */
export const templateOf = (id) => TEMPLATES.find((t) => t.id === id) ?? null;
