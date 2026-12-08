// The fixed vocabularies of the KombuisCo elements (K01, brief §7 and the reference screens): every status is a word, an
// icon and a tone, so status is never colour alone (R3.2). Tones map to pill classes in lib/styles.js.

/** Status pill: word, icon and tone per status (brief §7; icons and tones as the reference screens draw them). */
export const STATUS = Object.freeze({
  'needs-you': { label: 'Needs you', icon: 'hand', tone: 'accent' },
  waiting: { label: 'Waiting', icon: 'hourglass', tone: 'warn' },
  'waiting-for-approval': { label: 'Waiting for approval', icon: 'hourglass', tone: 'warn' },
  blocked: { label: 'Blocked', icon: 'blocked', tone: 'bad' },
  'in-progress': { label: 'In progress', icon: 'in-progress', tone: 'info' },
  done: { label: 'Done', icon: 'check', tone: 'ok' },
  approved: { label: 'Approved', icon: 'check', tone: 'ok' },
  draft: { label: 'Draft', icon: 'edit', tone: 'neutral' },
  'sent-back': { label: 'Sent back', icon: 'send-back', tone: 'bad' },
  'over-target': { label: 'Over target', icon: 'clock', tone: 'bad' },
  passed: { label: 'Passed', icon: 'check', tone: 'ok' },
  failed: { label: 'Failed', icon: 'x', tone: 'bad' },
  'not-started': { label: 'Not started', icon: 'clock', tone: 'line' },
  accepted: { label: 'Accepted', icon: 'check', tone: 'ok' },
  proposed: { label: 'Proposed', icon: 'edit', tone: 'warn' },
  merged: { label: 'Merged', icon: 'merge', tone: 'ok' },
  live: { label: 'Live', icon: 'production', tone: 'ok' },
  // Used by the budget card, teammates and the trace chain.
  accepting: { label: 'Accepting work', icon: 'check-circle', tone: 'ok' },
  paused: { label: 'Paused', icon: 'pause', tone: 'warn' },
  ready: { label: 'Ready', icon: 'check-circle', tone: 'ok' },
  queued: { label: 'Queued', icon: 'clock', tone: 'line' },
  'under-review': { label: 'Under review', icon: 'eye', tone: 'warn' },
  rejected: { label: 'Rejected', icon: 'x', tone: 'neutral' },
});

/** The statuses brief §7 lists for <kr-status-pill>; the rest of STATUS are extras the screens use. */
export const BRIEF_STATUSES = ['waiting', 'needs-you', 'blocked', 'in-progress', 'done', 'approved', 'draft', 'sent-back',
  'over-target', 'passed', 'failed', 'not-started', 'accepted', 'proposed', 'merged', 'live'];

export const statusOf = (s) => STATUS[s] ?? STATUS.draft;

/** Severity: word plus 1 to 4 filled bars. */
export const SEVERITY = Object.freeze({
  critical: { label: 'Critical', bars: 4, tone: 'bad' },
  high: { label: 'High', bars: 3, tone: 'warn' },
  medium: { label: 'Medium', bars: 2, tone: 'info' },
  low: { label: 'Low', bars: 1, tone: 'neutral' },
});

/** Model tiers: the swatch differs in lightness, and the name is always written. */
export const MODELS = Object.freeze({
  opus: { label: 'Opus' },
  sonnet: { label: 'Sonnet' },
  haiku: { label: 'Haiku' },
});

/** A teammate's state beside its name. */
export const TEAMMATE_STATES = Object.freeze({
  working: { label: 'Working', icon: null },
  waiting: { label: 'Waiting', icon: 'hourglass' },
  idle: { label: 'Idle', icon: 'clock' },
});

/** Commons post types, each with its own icon and tone. */
export const POST_TYPES = Object.freeze({
  'working-on': { label: 'Working on', icon: 'activity', tone: 'neutral' },
  question: { label: 'Question', icon: 'question', tone: 'info' },
  advice: { label: 'Advice', icon: 'advice', tone: 'ok' },
  proposal: { label: 'Proposal', icon: 'edit', tone: 'warn' },
  decision: { label: 'Decision', icon: 'decision', tone: 'ok' },
  blocker: { label: 'Blocker', icon: 'blocked', tone: 'bad' },
  handover: { label: 'Handover', icon: 'handover', tone: 'soft' },
});

/** The delivery flow: four studios, four gates, then Production (brief §6). */
export const STAGES = ['product', 'design', 'build', 'ops'];
export const STAGE_LABELS = { product: 'Product', design: 'Design', build: 'Build', ops: 'Ops', production: 'Production' };
export const GATES = Object.freeze({
  'product-package': { label: 'Product package gate', after: 'product' },
  'design-package': { label: 'Design package gate', after: 'design' },
  'build-package': { label: 'Build package gate', after: 'build' },
  'go-live': { label: 'Go-live gate', after: 'ops' },
});
export const GATE_AFTER = { product: 'product-package', design: 'design-package', build: 'build-package', ops: 'go-live' };

/** Run stations: the nine of the line (kombuisco-build-studio.md); the run card draws one segment each. */
export const STATIONS = ['intake', 'plan', 'design', 'build', 'test', 'review', 'approve', 'merge', 'release'];
