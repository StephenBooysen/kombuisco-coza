// Picks the provisioner adapter (stack.md §4). Services call this interface and never a cloud or a tool directly:
//   plan(design, kind) · estimateCost(design, kind) · apply({ from, signal }) · detectDrift(environment, design)
// No real provisioner is built yet (roadmap CHG-012: a cloud and an infrastructure-as-code tool are to be chosen, I9).
// Until one is, provisioning and drift detection are Unavailable (CHG-009): nothing is applied and nothing pretends to
// be. The plan and the cost estimate still come from the design itself (its resources and their cost per day), which
// needs no cloud. Tests hand register() a fake of their own (test/fixtures/fake-provisioner.js).
import { HttpError } from '../util/errors.js';

export const UNAVAILABLE_TEXT = 'Provisioning is unavailable: no provisioner is configured yet (roadmap CHG-012), so environments are designed and approved but not built, and drift is not checked.';
const PROVISIONERS = {};
const round = (n) => Math.round(n * 100) / 100;
const unavailable = () => new HttpError(503, 'provisioner_unavailable', UNAVAILABLE_TEXT);

/** What the design itself says, with no cloud: the plan and the cost per day. Used when there is no provisioner. */
function designOnly() {
  return {
    name: null,
    available: false,
    async plan(design) {
      const resources = design.resources ?? [];
      return {
        add: resources.filter((r) => r.state === 'new').reduce((n, r) => n + (r.creates ?? 1), 0),
        change: resources.filter((r) => r.state === 'changed').length,
        destroy: resources.filter((r) => r.state === 'removed').length,
      };
    },
    async estimateCost(design, kind) {
      return round((design.resources ?? []).reduce((sum, r) => sum + (r.costPerDay?.[kind] ?? 0), 0));
    },
    async* apply() { throw unavailable(); },
    async detectDrift() { throw unavailable(); },
  };
}

/** The provisioner named by INFRA_PROVISIONER, or the design-only stand-in (provisioning Unavailable) when none is. */
export function createProvisioner({ name = '' } = {}) {
  if (!name) return designOnly();
  const make = PROVISIONERS[name];
  if (!make) throw new Error(`No provisioner called "${name}": none is built yet (roadmap CHG-012), so provisioning is unavailable. Unset INFRA_PROVISIONER.`);
  return make();
}

/** Whether runs can be applied: false while there is no provisioner. */
export const canProvision = (provisioner) => provisioner?.available !== false;
export const provisionerUnavailable = unavailable;
