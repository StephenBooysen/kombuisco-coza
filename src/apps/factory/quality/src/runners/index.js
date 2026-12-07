// Phase 21: the test runner adapter (root design.md §9). `run(suite, input)` runs one suite in one environment and says
// what passed, what failed and what it measured. No real test runner is built yet (roadmap CHG-011): until one is,
// there is none and testing in environments shows as Unavailable (CHG-009); nothing pretends to run a suite. Tests hand
// register() a fake of their own (test/fixtures/fake-runner.js).
const RUNNERS = {};

/** The runner named by TEST_RUNNER, or null (Unavailable) when none is set. */
export function createRunner({ name = '' } = {}) {
  if (!name) return null;
  const make = RUNNERS[name];
  if (!make) throw new Error(`TEST_RUNNER=${name} is not a test runner here: none is built yet (roadmap CHG-011), so testing in environments is unavailable. Unset TEST_RUNNER.`);
  return make();
}

export const UNAVAILABLE_TEXT = 'Testing in environments is unavailable: no test runner is configured yet (roadmap CHG-011).';
