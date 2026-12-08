// Sample data for the KombuisCo component gallery at /dev/kombuisco (K01). Development only. It follows the Acme Retail seed story
// (PRD-031 Same-day delivery slots) and the seed's people, never the reference set's sample product (R6.2). Each entry is
// one specimen: the state it shows, its attributes, its .data and, for pills, its text.

const PEOPLE = {
  lerato: { kind: 'person', name: 'Lerato M.', role: 'Product Lead, Delivery' },
  naledi: { kind: 'person', name: 'Naledi K.', role: 'Product Manager, Digital' },
  priya: { kind: 'person', name: 'Priya S.', role: 'Software Engineer' },
  stevie: { kind: 'person', name: 'Stevie', role: 'Head of Platform Engineering' },
  thabo: { kind: 'person', name: 'Thabo N.', role: 'Enterprise Architect' },
};

const TEAM = {
  ada: { kind: 'teammate', name: 'Ada', job: 'Product teammate', model: 'sonnet', ground: 'peach', hair: 'long' },
  juno: { kind: 'teammate', name: 'Juno', job: 'UX Lead', model: 'sonnet', ground: 'lilac', hair: 'bun' },
  bo: { kind: 'teammate', name: 'Bo', job: 'Coding teammate', model: 'sonnet', ground: 'mint', hair: 'crop' },
  tess: { kind: 'teammate', name: 'Tess', job: 'Test Lead', model: 'haiku', ground: 'butter', hair: 'bun' },
  rafa: { kind: 'teammate', name: 'Rafa', job: 'Solution architect', model: 'opus', ground: 'sky', hair: 'sweep' },
  otto: { kind: 'teammate', name: 'Otto', job: 'Platform teammate', model: 'sonnet', ground: 'sand', hair: 'antenna' },
  mira: { kind: 'teammate', name: 'Mira', job: 'Business analyst', model: 'sonnet', ground: 'sage', hair: 'long' },
  sable: { kind: 'teammate', name: 'Sable', job: 'Security teammate', model: 'opus', ground: 'rose', hair: 'sweep' },
};

const CHECKS_PASS = [
  { name: 'PRD complete with goals and non-goals', passed: true, mustPass: true, reason: 'All sections filled' },
  { name: 'Every story has acceptance criteria', passed: true, mustPass: true, reason: '8 of 8 stories' },
  { name: 'UX flows and prototype attached', passed: true, reason: '3 flows, 1 prototype' },
  { name: 'Accessibility review: no open AA issues', passed: true, mustPass: true },
  { name: 'No open questions on the Commons thread', passed: true },
  { name: 'Fits the release capacity', passed: true },
  { name: 'Linked to an objective', passed: true, reason: 'O2 Same-day delivery' },
];

const CHECKS_BLOCKED = [
  { name: 'Every story has a technical design', passed: true, mustPass: true, reason: '8 of 8' },
  { name: 'Architecture decisions accepted', passed: false, mustPass: true, reason: 'ADR-020 is still proposed' },
  { name: 'Threat model accepted', passed: true, mustPass: true },
  { name: 'Contracts versioned', passed: true },
  { name: 'Quality attributes have targets', passed: true },
  { name: 'Test analysis drafted', passed: true },
];

const GATE = {
  id: 'PP-031', gate: 'Product package gate', route: { from: 'Product Studio', to: 'Design Studio' }, status: 'waiting-for-approval',
  title: 'Approve the product package for PRD-031 Same-day delivery slots',
  requested: 'Requested by Lerato M. · 2 days ago · target 1 day',
  contents: [
    { label: 'PRD-031 product requirements', href: '#prd', status: 'approved' },
    { label: '8 stories with acceptance criteria', href: '#stories', status: 'ready' },
    { label: 'UX flows and prototype', href: '#ux', status: 'done' },
  ],
  checks: CHECKS_PASS,
  evidence: {
    summary: 'Customers pick a two-hour delivery slot for today at checkout. Slots close 90 minutes before they start.',
    stats: [{ label: 'Stories', value: '8' }, { label: 'Acceptance criteria', value: '31' }, { label: 'Prototype screens', value: '6' }, { label: 'Cost', value: '$4.18' }],
    screenshots: [{ caption: 'Slot picker, phone' }, { caption: 'Slot sold out' }, { caption: 'Order confirmed' }],
    risks: [{ text: 'Store pickers may not finish orders in a 90-minute window.', level: 'medium' }, { text: 'Courier capacity on Saturdays is unknown.', level: 'low' }],
  },
  approvers: [{ ...PEOPLE.lerato, vote: 'approved', at: '1d' }, { ...PEOPLE.stevie, role: 'Approver', vote: 'waiting', you: true }],
  cost: { spent: 4.18, budget: 15 },
  approveLabel: 'Approve and hand to Design',
  next: { studio: 'Design Studio', teammates: [TEAM.rafa, TEAM.mira] },
  thread: 'PRD-031',
  sentBackTo: 'Product Studio',
};

const GATE_BLOCKED = {
  ...GATE, id: 'DP-029', gate: 'Design package gate', route: { from: 'Design Studio', to: 'Build Studio' },
  title: 'Approve the design package for PRD-029 Click and collect lockers', checks: CHECKS_BLOCKED,
  blockedReason: "Can't approve until ADR-020 is accepted. ADR-020 is still proposed; Thabo N. is reviewing it.",
  approveLabel: 'Approve and hand to Build', next: { studio: 'Build Studio', teammates: [TEAM.bo, TEAM.tess] }, thread: 'PRD-029',
};

const RECORD = {
  id: 'PRD-031', type: 'Package', typeIcon: 'gate', status: 'waiting-for-approval', title: 'Approve the product package for PRD-031 Same-day delivery slots',
  href: '#gate', meta: 'Product → Design · 7 of 7 checks pass · waited 2 days, target 1 day · Design Studio teammates are waiting on this',
  owner: PEOPLE.lerato, approvers: [PEOPLE.lerato, PEOPLE.stevie], teammates: [TEAM.ada, TEAM.juno], cost: { spent: 4.18 },
  actions: [{ id: 'approve', label: 'Approve', icon: 'check', kind: 'primary' }, { id: 'send-back', label: 'Send back', icon: 'send-back' }, { label: 'Open gate', href: '#gate', kind: 'ghost' }],
};

const STATIONS = [
  { name: 'Intake', state: 'done', model: 'haiku', cost: 0.02 }, { name: 'Plan', state: 'done', model: 'sonnet', cost: 0.11 },
  { name: 'Build', state: 'done', model: 'sonnet', cost: 0.18 }, { name: 'Test', state: 'failed', model: 'haiku', cost: 0.04 },
  { name: 'Repair', state: 'current', model: 'sonnet', cost: 0.06 }, { name: 'Review', state: 'todo' },
  { name: 'Security', state: 'skipped' }, { name: 'Approve', state: 'todo' }, { name: 'Merge', state: 'todo' },
];

const DIFF = {
  file: 'src/slots/window.js',
  lines: [
    { type: 'ctx', old: 12, new: 12, text: 'export function closesAt(slot) {' },
    { type: 'del', old: 13, text: '  return slot.start - 60 * MINUTE;' },
    { type: 'add', new: 13, text: '  return slot.start - CUTOFF_MINUTES * MINUTE;' },
    { type: 'chg', old: 14, new: 14, was: '  // one hour before', text: '  // 90 minutes before (PRD-031 R2)' },
    { type: 'ctx', old: 15, new: 15, text: '}' },
    { type: 'add', new: 16, text: 'export const CUTOFF_MINUTES = 90;' },
  ],
};

export const SAMPLES = {
  'kr-mark': [
    { state: 'mark', attrs: { size: '48' } },
    { state: 'lockup', attrs: { size: '40', variant: 'lockup' } },
  ],
  'kr-icon': [{ state: 'set', icons: true }],
  'kr-status-pill': ['waiting', 'needs-you', 'blocked', 'in-progress', 'done', 'approved', 'draft', 'sent-back', 'over-target', 'passed',
    'failed', 'not-started', 'accepted', 'proposed', 'merged', 'live'].map((s) => ({ state: s, attrs: { status: s }, inline: true })),
  'kr-severity-badge': ['critical', 'high', 'medium', 'low'].map((l) => ({ state: l, attrs: { level: l }, inline: true })),
  'kr-model-badge': ['opus', 'sonnet', 'haiku'].map((m) => ({ state: m, attrs: { model: m }, inline: true })),
  'kr-cost-meter': [
    { state: 'normal', attrs: { label: 'Factory today', spent: '0.29', budget: '20' } },
    { state: 'normal', label: 'normal, a record', attrs: { label: 'PRD-031', spent: '4.18', budget: '15' } },
    { state: 'over-budget', attrs: { label: 'Bo today', spent: '9.40', budget: '8' } },
  ],
  'kr-state': [
    { state: 'empty', attrs: { kind: 'empty', heading: 'Nothing needs you', body: 'Approvals and questions for you land here. Teammates keep working meanwhile.' } },
    { state: 'loading', attrs: { kind: 'loading', label: 'Loading approvals' } },
    { state: 'error', attrs: { kind: 'error', heading: "Couldn't load approvals", body: "The factory API didn't answer in 10 seconds." } },
  ],
  'kr-teammate-chip': [
    { state: 'working', attrs: { name: 'Bo', job: 'Coding teammate', model: 'sonnet', state: 'working', ground: 'mint', hair: 'crop' } },
    { state: 'waiting', attrs: { name: 'Juno', job: 'UX Lead', model: 'sonnet', state: 'waiting', ground: 'lilac', hair: 'bun' } },
    { state: 'idle', attrs: { name: 'Tess', job: 'Test Lead', model: 'haiku', state: 'idle', ground: 'butter', hair: 'bun' } },
  ],
  'kr-human-chip': [
    { state: 'owner', attrs: { name: 'Lerato M.', job: 'Product Lead, Delivery', mark: 'Owner' } },
    { state: 'approver', attrs: { name: 'Stevie', job: 'Head of Platform Engineering', mark: 'Approver' } },
  ],
  'kr-avatar-stack': [
    { state: 'mixed', attrs: { label: 'Working on PRD-031' }, data: [PEOPLE.lerato, TEAM.ada, TEAM.juno, PEOPLE.thabo] },
    { state: 'overflow', attrs: { label: 'Teammates', max: '3' }, data: [TEAM.ada, TEAM.juno, TEAM.bo, TEAM.tess, TEAM.otto, TEAM.sable] },
  ],
  'kr-vote': [
    { state: 'approved', attrs: { name: 'Lerato M.', vote: 'approved' }, inline: true },
    { state: 'waiting', attrs: { name: 'Stevie', vote: 'waiting' }, inline: true },
  ],
  'kr-record-card': [
    { state: 'needs-you', attrs: { 'needs-you': '' }, data: RECORD },
    { state: 'default', data: { ...RECORD, id: 'PRD-027', status: 'in-progress', title: 'Substitutions you can trust', href: '#prd-027', meta: 'Design · Rafa is drafting the solution architecture', actions: [] } },
    { state: 'selected', attrs: { selected: '' }, data: { ...RECORD, id: 'PRD-029', status: 'blocked', title: 'Click and collect lockers', href: '#prd-029', meta: "Design → Build · can't approve until ADR-020 is accepted", actions: [] } },
  ],
  'kr-run-card': [
    { state: 'needs-you', data: { id: 'qa7-1c0d93', status: 'needs-you', title: 'PR-221 Slot cutoff at 90 minutes', href: '#run', stations: 9, done: 3, at: 'approve', teammate: TEAM.bo, model: 'sonnet', cost: 0.41 } },
    { state: 'in-progress', data: { id: 'b52-77e1a0', status: 'in-progress', title: 'PR-224 Sold-out slot message', lastTool: 'run_tests web-storefront --filter slots', stations: 9, done: 4, at: 'test', teammate: TEAM.tess, model: 'haiku', cost: 0.12 } },
    { state: 'queued', data: { id: 'c90-3d4f11', status: 'queued', title: 'PR-225 Slot picker on phones', stations: 9, done: 0, teammate: TEAM.bo, model: 'sonnet', cost: 0 } },
  ],
  'kr-run-stepper': [{ state: 'done, current, failed, skipped, todo', data: { stations: STATIONS } }],
  'kr-flow-breadcrumb': [
    { state: 'in-progress', attrs: { stage: 'build' } },
    { state: 'at-gate', attrs: { stage: 'design', 'at-gate': '' } },
    { state: 'compact', attrs: { stage: 'design', 'at-gate': '', compact: '' } },
    { state: 'production', attrs: { stage: 'production' } },
  ],
  'kr-trace-chain': [{ state: 'done, current, todo', data: [
    { id: 'ST-311', label: 'Story', status: 'done', href: '#st' }, { id: 'TD-042', label: 'Tech design', status: 'done', statusLabel: 'Accepted', href: '#td' },
    { id: 'TK-118', label: 'Task', status: 'done', href: '#tk' }, { id: 'PR-221', label: 'Pull request', status: 'current', statusLabel: 'Waiting for approval', href: '#pr' },
    { id: 'TC-77', label: 'Test case', status: 'todo', href: '#tc' },
  ] }],
  'kr-approval-gate': [
    { state: 'compact', attrs: { variant: 'compact' }, data: GATE, width: 420 },
    { state: 'review', attrs: { variant: 'full', state: 'review' }, data: GATE },
    { state: 'blocked', attrs: { variant: 'full' }, data: GATE_BLOCKED },
    { state: 'send-back', attrs: { variant: 'compact', state: 'send-back' }, data: GATE, width: 420 },
    { state: 'approved', attrs: { variant: 'compact', state: 'approved' }, data: GATE, width: 420 },
    { state: 'sent-back', attrs: { variant: 'compact', state: 'sent-back' }, data: { ...GATE, reason: 'Story 6 has no acceptance criterion for a sold-out slot.' }, width: 420 },
  ],
  'kr-readiness-checks': [
    { state: 'pass', data: CHECKS_PASS.slice(0, 4) },
    { state: 'fail', data: CHECKS_BLOCKED.slice(0, 4) },
  ],
  'kr-evidence-pack': [{ state: 'default', attrs: { 'package-id': 'PP-031' }, data: GATE.evidence }],
  'kr-list-toolbar': [{ state: 'default', data: {
    filters: [{ id: 'mine', label: 'Mine', count: 4, pressed: true }, { id: 'waiting', label: 'Waiting', count: 7 }, { id: 'blocked', label: 'Blocked', count: 2 }],
    search: { placeholder: 'Search epics' }, savedViews: [{ id: 'all', label: 'All epics' }, { id: 'q1', label: 'This quarter' }], savedView: 'all',
    modes: ['list', 'board', 'timeline', 'graph', 'cards'], mode: 'list',
  } }],
  'kr-data-table': ['comfortable', 'compact'].map((density) => ({ state: density, attrs: { density }, data: {
    caption: `Pull requests (${density})`, selected: 'PR-221',
    columns: [{ key: 'pr', label: 'Pull request', kind: 'link' }, { key: 'title', label: 'Title' }, { key: 'status', label: 'Status', kind: 'status' },
      { key: 'repo', label: 'Repository', kind: 'mono', hideNarrow: true }, { key: 'cost', label: 'Cost', kind: 'money' }],
    rows: [
      { id: 'PR-221', title: 'Slot cutoff at 90 minutes', status: { status: 'needs-you' }, repo: 'acme/web-storefront', cost: 0.41 },
      { id: 'PR-224', title: 'Sold-out slot message', status: { status: 'in-progress' }, repo: 'acme/web-storefront', cost: 0.12 },
      { id: 'PR-219', title: 'Slots API pagination', status: { status: 'merged' }, repo: 'acme/slots-api', cost: 1.06 },
    ].map((r) => ({ ...r, pr: { text: r.id, href: `#${r.id.toLowerCase()}` } })),
  } })),
  'kr-kanban': [
    { state: 'default', attrs: { label: 'Ideas board' }, data: { columns: [
      { id: 'new', name: 'New', cards: [{ id: 'ID-090', title: 'Slot reminders by SMS', meta: '12 notes', status: 'draft' }] },
      { id: 'review', name: 'Under review', cards: [{ id: 'ID-077', title: 'Same-day delivery slots', meta: '41 notes · RICE 42', status: 'under-review' }, { id: 'ID-081', title: 'Locker pickup', meta: '9 notes', status: 'under-review' }] },
      { id: 'accepted', name: 'Accepted', cards: [] },
    ] } },
    { state: 'fold-empty', attrs: { label: 'The line', 'fold-empty': '' }, data: { columns: [
      { id: 'plan', name: 'Plan', cards: [{ id: 'TK-120', title: 'Cutoff config', status: 'in-progress' }] },
      { id: 'build', name: 'Build', cards: [] },
      { id: 'test', name: 'Test', cards: [{ id: 'TK-118', title: 'Slot window rules', status: 'failed' }] },
      { id: 'review', name: 'Review', cards: [] },
      { id: 'approve', name: 'Approve', cards: [{ id: 'PR-221', title: 'Slot cutoff at 90 minutes', status: 'needs-you' }] },
    ] } },
  ],
  'kr-properties': ['read', 'edit'].map((mode) => ({ state: mode, attrs: { mode, label: 'PRD-031 properties' }, data: { fields: [
    { key: 'status', label: 'Status', value: 'waiting-for-approval', type: 'status', options: ['draft', 'in-progress', 'waiting-for-approval', 'approved'] },
    { key: 'owner', label: 'Owner', value: 'Lerato M.' },
    { key: 'objective', label: 'Objective', value: 'O2 Same-day delivery' },
    { key: 'teammates', label: 'Teammates', value: ['Ada', 'Juno'], type: 'list' },
    { key: 'revision', label: 'Revision', value: '14', readOnly: true },
  ] } })),
  'kr-markdown-editor': ['clean', 'dirty', 'stale'].map((state) => ({ state, attrs: { 'record-id': 'PRD-031', revision: state === 'stale' ? '14' : '15', state },
    data: { body: '## Problem\n\nCustomers cannot choose a delivery time for orders placed today.\n\n## Goal\n\nOffer two-hour slots for same-day delivery, closing 90 minutes before each slot starts.' } })),
  'kr-commons-post': [
    { state: 'question', data: { type: 'question', author: { ...TEAM.bo, owner: 'Priya S.' }, time: '12m ago', body: 'Should a slot that sells out while the customer is paying release the order, or hold it for ten minutes?', record: { id: 'ST-311', href: '#st' }, aiBudget: { used: 2, max: 6 } } },
    { state: 'decision', data: { type: 'decision', author: PEOPLE.lerato, time: 'Just now', body: 'Hold it for ten minutes, then offer the next free slot.', record: { id: 'ST-311', href: '#st' }, replies: 3 } },
    ...['working-on', 'advice', 'proposal', 'blocker', 'handover'].map((type, i) => ({ state: type, data: {
      type, author: i % 2 ? PEOPLE.thabo : { ...[TEAM.ada, TEAM.rafa, TEAM.otto][i / 2], owner: 'Lerato M.' }, time: `${i + 1}h ago`,
      body: {
        'working-on': 'Drafting the Risks section of PRD-031 from the support notes.',
        advice: 'Put the cutoff in configuration; stores will ask for different windows.',
        proposal: 'Split story 6 into sold-out and closed-slot cases.',
        blocker: 'ADR-020 is still proposed, so the design package cannot pass.',
        handover: 'Product package approved. Rafa and Mira start the design now.',
      }[type],
      record: { id: 'PRD-031' },
    } })),
  ],
  'kr-sync-badge': [
    { state: 'synced', attrs: { key: 'ACME-311', 'synced-at': '2026-12-05T13:14:00Z', now: '2026-12-05T13:18:00Z' }, inline: true },
    { state: 'synced', label: 'synced, git', attrs: { key: 'web-storefront#221', system: 'Git', 'synced-at': '2026-12-05T12:18:00Z', now: '2026-12-05T13:18:00Z' }, inline: true },
    { state: 'conflict', attrs: { key: 'ACME-318', conflict: '' }, inline: true },
  ],
  'kr-diff-viewer': ['inline', 'split'].map((mode) => ({ state: mode, attrs: { mode }, data: DIFF })),
  'kr-budget-card': [
    { state: 'accepting', attrs: { state: 'accepting', spent: '0.29', budget: '20' }, width: 248 },
    { state: 'paused', attrs: { state: 'paused', spent: '20.40', budget: '20' }, width: 248 },
  ],
  'kr-kill-switch': [
    { state: 'ready', attrs: { scope: 'all' }, width: 248 },
    { state: 'confirm', attrs: { scope: 'all', confirming: '' }, width: 248 },
  ],
};
