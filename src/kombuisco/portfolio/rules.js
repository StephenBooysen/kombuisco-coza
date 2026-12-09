// The portfolio layer's rules (K09): the products register, strategic themes, value streams, portfolio epics and lean
// portfolio management. Pure functions, so the routes and the tests use the same rules. The words people read for
// each value (Discovery, In build …) are in system/config/copy.yaml; these are the values stored in the files.

/** A product's lifecycle stage (R5.1). `retired` is set only by retiring it (R5.4). */
export const PRODUCT_STAGES = Object.freeze(['discovery', 'in-build', 'live', 'sunset', 'retired']);
/** The model a product's teammates use unless told otherwise (R5.1). */
export const MODELS = Object.freeze(['haiku', 'sonnet', 'opus']);
/** The four handovers each product names approvers for (R5.2), in order. */
export const PRODUCT_GATES = Object.freeze(['product-package', 'design-package', 'build-package', 'go-live']);
/** The systems a product syncs with (R5.3); their health is the integration services' (K06). */
export const INTEGRATIONS = Object.freeze(['jira', 'bitbucket', 'target-process', 'figma']);
/** A strategic theme's status (R2.1). */
export const THEME_STATUSES = Object.freeze(['proposed', 'active', 'achieved', 'retired']);
/** A portfolio epic's stages, the Portfolio Kanban's columns (R6.2). The first is the Funnel. */
export const EPIC_STAGES = Object.freeze(['captured', 'reviewing', 'analysing', 'ready', 'implementing', 'done']);
/** Moves that open a go/no-go decision for lean portfolio management (R6.3). */
export const GATED_MOVES = Object.freeze(['analysing>ready', 'ready>implementing']);
/** The hypothesis template (R6.1): For, Who, The, Is a, That, Unlike, Our solution. */
export const HYPOTHESIS_FIELDS = Object.freeze(['for', 'who', 'the', 'is_a', 'that', 'unlike', 'our_solution']);
/** A portfolio epic's size (R6.1), and the relative job size WSJF divides by when none is given. */
export const SIZES = Object.freeze(['S', 'M', 'L', 'XL']);
export const JOB_SIZE = Object.freeze({ S: 1, M: 2, L: 3, XL: 5 });
/** The values a WSJF input takes (the modified Fibonacci scale of the design). */
export const WSJF_SCALE = Object.freeze([1, 2, 3, 5, 8, 13, 20]);
export const WSJF_INPUTS = Object.freeze(['business_value', 'time_criticality', 'risk_reduction']);

/** What a new product, portfolio and decision start with when product/products.yaml and portfolios.yaml say nothing. */
export const DEFAULTS = Object.freeze({
  product: Object.freeze({ stage: 'discovery', default_model: 'sonnet', spend_cap_day: 0, budget_year: 0 }),
  restore_days: 30,
  wip_limit: 3,
  scorecard: 'wsjf',
  decision_target_hours: 72,
});

const KEY = /^[A-Z][A-Z0-9]{1,9}$/;
export const isProductKey = (key) => KEY.test(String(key ?? ''));

/** A product key from its name: its first letters, upper case ("Same Day Delivery" → "SDD", "Delivery" → "DEL"). */
export function keyFrom(title, taken = new Set()) {
  const words = String(title ?? '').toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
  let base = words.length > 1 ? words.map((w) => w[0]).join('').slice(0, 4) : (words[0] ?? 'PRD').slice(0, 3);
  if (base.length < 2) base = `${base}${(words[0] ?? 'PRD').slice(1, 3)}`.slice(0, 3);
  if (!/^[A-Z]/.test(base)) base = `P${base}`.slice(0, 4);
  let key = base;
  for (let n = 2; taken.has(key); n++) key = `${base}${n}`;
  return key;
}

/**
 * WSJF (R6.1, K09 design): (business value + time criticality + risk reduction) / job size, to one decimal. The job
 * size is the one given, else the size's (S 1, M 2, L 3, XL 5). Null until every input is there.
 */
export function wsjfOf(inputs = {}, size = null) {
  const values = WSJF_INPUTS.map((k) => Number(inputs?.[k]));
  if (values.some((v) => !(v > 0))) return null;
  const job = Number(inputs?.job_size) > 0 ? Number(inputs.job_size) : JOB_SIZE[size] ?? null;
  if (!job) return null;
  return Math.round((values.reduce((a, b) => a + b, 0) / job) * 10) / 10;
}

/** Problems with WSJF inputs: each on the scale, the job size positive. [{ field, message }] */
export function wsjfProblems(inputs) {
  if (inputs == null) return [];
  if (typeof inputs !== 'object' || Array.isArray(inputs)) return [{ field: 'wsjf_inputs', message: 'wsjf_inputs is an object: business_value, time_criticality, risk_reduction (and job_size).' }];
  const out = [];
  for (const k of WSJF_INPUTS) {
    if (inputs[k] != null && !WSJF_SCALE.includes(Number(inputs[k]))) out.push({ field: `wsjf_inputs.${k}`, message: `${k} is one of ${WSJF_SCALE.join(', ')}.` });
  }
  if (inputs.job_size != null && !(Number(inputs.job_size) > 0)) out.push({ field: 'wsjf_inputs.job_size', message: 'job_size is more than zero.' });
  return out;
}

export const nextStage = (stage) => EPIC_STAGES[EPIC_STAGES.indexOf(stage) + 1] ?? null;
export const isGated = (from, to) => GATED_MOVES.includes(`${from}>${to}`);

/**
 * Whether a portfolio epic may go from `from` to `to` (R6.2): one stage on, or to Done (stopped) from any stage before
 * it. Then what each stage needs first: a theme to leave the Funnel (the design: "Epics without a theme can't leave
 * the Funnel"), the whole hypothesis to start Analysing (the epic owner writes it in Reviewing), an outcome and an MVP
 * to be Ready (the lean business case, made in Analysing), and a product to start Implementing.
 * Returns the reasons it may not, in words; an empty list means it may.
 */
export function moveProblems(epic, to) {
  const from = epic.stage ?? 'captured';
  if (!EPIC_STAGES.includes(to)) return [`to must be one of ${EPIC_STAGES.join(', ')}.`];
  if (from === to) return [`${epic.id} is already ${to}.`];
  if (from === 'done') return [`${epic.id} is done: it moves no further.`];
  if (to !== 'done' && to !== nextStage(from)) return [`${epic.id} is ${from}: it moves on to ${nextStage(from)}, or to done if it is stopped.`];
  if (to === 'done') return [];
  const out = [];
  if (from === 'captured' && !(epic.themes ?? []).length) out.push(`${epic.id} supports no strategic theme: an epic without one can't leave the Funnel.`);
  if (to === 'analysing') {
    const missing = HYPOTHESIS_FIELDS.filter((f) => !String(epic.hypothesis?.[f] ?? '').trim());
    if (missing.length) out.push(`The epic owner writes the whole hypothesis in Reviewing first: ${missing.map((f) => f.replace(/_/g, ' ')).join(', ')} ${missing.length === 1 ? 'is' : 'are'} missing.`);
  }
  if (to === 'ready') {
    if (!(epic.outcomes ?? []).length) out.push('The lean business case needs at least one business outcome.');
    if (!String(epic.mvp ?? '').trim()) out.push('The lean business case needs the MVP: the smallest thing that tests the hypothesis.');
  }
  if (to === 'implementing' && !(epic.products ?? []).length) out.push(`${epic.id} touches no product: name at least one, so teammates know where to draft product epics.`);
  return out;
}

/** The WIP check for Implementing (R6.4): the reason a move is refused, or null. `implementing` excludes the epic itself. */
export function wipProblem({ portfolio, limit, implementing, epicId }) {
  if (!(limit > 0) || implementing < limit) return null;
  return `Implementing is limited to ${limit} epic${limit === 1 ? '' : 's'} for ${portfolio}, and ${implementing} ${implementing === 1 ? 'is' : 'are'} in progress: ${epicId} waits in Ready until one is done.`;
}

/**
 * Problems with a product's gate approvers (R5.2): every gate names at least one person, and each holds the Approver
 * role (K05.1). `isPerson(id)` says an id is not a teammate; `isApprover(id)` that access.yaml gives them Approver.
 */
export function gateProblems(gates, { isPerson = () => true, isApprover = () => true } = {}) {
  if (gates == null) return [];
  if (typeof gates !== 'object' || Array.isArray(gates)) return [{ field: 'gates', message: `gates names the approvers of each gate: ${PRODUCT_GATES.join(', ')}.` }];
  const out = [];
  for (const key of Object.keys(gates)) if (!PRODUCT_GATES.includes(key)) out.push({ field: `gates.${key}`, message: `${key} is not a gate: ${PRODUCT_GATES.join(', ')}.` });
  // A gate not named yet is allowed while the product is in Discovery (gatesComplete); one that is named needs a person.
  for (const gate of PRODUCT_GATES.filter((g) => g in gates)) {
    const list = gates[gate];
    if (!Array.isArray(list) || !list.length || list.some((p) => typeof p !== 'string' || !p)) {
      out.push({ field: `gates.${gate}`, message: `Every gate needs at least one person: ${gate} names none.` });
      continue;
    }
    const agents = list.filter((p) => !isPerson(p));
    if (agents.length) out.push({ field: `gates.${gate}`, message: `${agents.join(', ')} ${agents.length === 1 ? 'is a teammate' : 'are teammates'}: teammates never approve (D10).` });
    const lacking = list.filter((p) => isPerson(p) && !isApprover(p));
    if (lacking.length) out.push({ field: `gates.${gate}`, message: `${lacking.join(', ')} ${lacking.length === 1 ? 'does not hold' : 'do not hold'} the Approver role, so they cannot approve the ${gate} (K05.1).` });
  }
  return out;
}

/** Whether every gate names someone: a product needs that to leave Discovery (R5.2). */
export const gatesComplete = (gates) => PRODUCT_GATES.every((g) => Array.isArray(gates?.[g]) && gates[g].length > 0);

/** A key result's progress from its baseline to its target, 0 to 1, or null when it isn't measured (R1.2). */
export function keyResultProgress(kr) {
  const [base, target, now] = [Number(kr?.baseline), Number(kr?.target), Number(kr?.current)];
  if (![base, target, now].every(Number.isFinite) || kr?.current == null || kr?.current === '') return null;
  if (target === base) return now === target ? 1 : 0;
  return Math.max(0, Math.min(1, (now - base) / (target - base)));
}

/** A goal's progress: the mean of its measured key results, or null. */
export function goalProgress(goal) {
  const values = (goal?.key_results ?? []).map(keyResultProgress).filter((v) => v !== null);
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}

/** Problems with key results or measures: each a measure with numbers for its baseline and target. */
export function measureProblems(list, field) {
  if (list == null) return [];
  if (!Array.isArray(list)) return [{ field, message: `${field} is a list of { measure, baseline, target, current }.` }];
  const out = [];
  list.forEach((m, i) => {
    if (!m || typeof m !== 'object' || !String(m.measure ?? '').trim()) out.push({ field: `${field}.${i}.measure`, message: `Each of ${field} needs a measure: what is counted.` });
    for (const k of ['baseline', 'target', 'current']) {
      if (m?.[k] != null && m[k] !== '' && !Number.isFinite(Number(m[k]))) out.push({ field: `${field}.${i}.${k}`, message: `${k} is a number.` });
    }
  });
  return out;
}

/** The days left to restore a retired product (R5.4), or 0 when the window has passed. */
export function restoreDaysLeft(retiredAt, nowIso, days = DEFAULTS.restore_days) {
  const until = Date.parse(retiredAt) + days * 86_400_000;
  const left = (until - Date.parse(nowIso)) / 86_400_000;
  return left > 0 ? Math.ceil(left) : 0;
}
