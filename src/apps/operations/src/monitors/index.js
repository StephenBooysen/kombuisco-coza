// The monitoring adapter (root design.md §9): what production says about an SLO (its error budget burned) and about a
// goal's measure (its value today). No monitoring platform is connected yet (roadmap CHG-014): until one is, there is
// none and SLO budgets and goal measures show as Unavailable (CHG-009); nothing pretends to watch production. Tests
// hand register() a fake of their own (test/fixtures/fake-monitor.js).
const MONITORS = {};

export const UNAVAILABLE_TEXT = 'Monitoring is unavailable: no monitoring platform is connected yet (roadmap CHG-014), so error budgets and goal measures are not read.';

/** The monitor named by OPERATIONS_MONITOR, or null (Unavailable) when none is set. */
export function createMonitor({ name = '', store } = {}) {
  if (!name) return null;
  const make = MONITORS[name];
  if (!make) throw new Error(`OPERATIONS_MONITOR=${name} is not a monitoring platform here: none is connected yet (roadmap CHG-014), so monitoring is unavailable. Unset OPERATIONS_MONITOR.`);
  return make({ store });
}
