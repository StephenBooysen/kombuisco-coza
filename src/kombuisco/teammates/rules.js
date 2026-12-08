// The teammate registry's rules (K04.7, R3.3, R4, R7): stages, the hire steps, who may post, and what a definition may
// hold. Pure functions, so the routes and the tests use the same rules.

export const STAGES = Object.freeze(['draft', 'onboarding', 'evaluation', 'active', 'paused', 'retired']);

/** The hire flow, in order (R7.1). Each step is recorded in the teammate's hire_steps. */
export const HIRE_STEPS = Object.freeze(['template', 'configure', 'evaluate', 'activate']);

/** The AI replies a thread gets unless its root names another budget (R3.2; kombuisco-teammates.md, six replies). */
export const DEFAULT_REPLY_BUDGET = 6;

/** Stages in which a teammate may post to a live channel (R3.3): draft, paused and retired may not. */
const POSTING_STAGES = Object.freeze(['onboarding', 'evaluation', 'active']);
export const mayPost = (stage) => POSTING_STAGES.includes(stage);

/** The next step the hire flow expects after `done` (an array of step names), or null when all are done. */
export function nextHireStep(done) {
  return HIRE_STEPS.find((s) => !done.includes(s)) ?? null;
}

/**
 * Checks a teammate definition's fields (R4.1). Returns a list of { field, message }; an empty list means it is valid.
 * `owners` is a function that says whether a name is a person (not a teammate). A teammate is active only with a named
 * human owner and a passed evaluation (R4.3, R7.2).
 */
export function definitionProblems(data, { owners = () => true } = {}) {
  const problems = [];
  const add = (field, message) => problems.push({ field, message });
  if (data.stage != null && !STAGES.includes(data.stage)) add('stage', `stage must be one of ${STAGES.join(', ')}.`);
  if (data.owner != null && (typeof data.owner !== 'string' || !owners(data.owner))) add('owner', 'owner must name a person in the factory, not a teammate.');
  for (const field of ['tools', 'context_recipe', 'skills']) {
    if (data[field] != null && (!Array.isArray(data[field]) || data[field].some((v) => typeof v !== 'string'))) add(field, `${field} must be a list of names.`);
  }
  if (data.budget != null) {
    for (const k of ['daily', 'monthly']) {
      if (data.budget[k] != null && !(Number(data.budget[k]) >= 0)) add(`budget.${k}`, `budget.${k} must be zero or more.`);
    }
  }
  if (data.stage === 'active') {
    if (!data.owner) add('owner', 'An active teammate needs a named human owner.');
    if (data.evaluation?.status !== 'passed') add('evaluation', 'A teammate becomes active only after its evaluation has passed.');
  }
  return problems;
}

/** Whether `actor` (kind, id) is one of the teammate's own: the teammate itself or its named owner. */
export const isOwnerOrSelf = (actor, teammate) => actor.kind === 'teammate'
  ? actor.id === teammate.id
  : actor.kind === 'person' && teammate.owner != null && actor.id === teammate.owner;
