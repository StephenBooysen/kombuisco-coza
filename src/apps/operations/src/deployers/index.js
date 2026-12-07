// The deployer adapter (root design.md §9): `deploy(release, step)` puts a release in production for a share of the
// traffic, `rollback(release, reason)` returns production to what was there. No real deployer is built yet (roadmap
// CHG-013): until one is, there is none and deploying shows as Unavailable (CHG-009); nothing pretends to deploy.
// Tests hand register() a fake of their own (test/fixtures/fake-deployer.js).
const DEPLOYERS = {};

export const UNAVAILABLE_TEXT = 'Deploying is unavailable: no deployer is configured yet (roadmap CHG-013), so a release can be prepared and approved but not deployed.';

/** The deployer named by OPERATIONS_DEPLOYER, or null (Unavailable) when none is set. */
export function createDeployer({ name = '', host } = {}) {
  if (!name) return null;
  const make = DEPLOYERS[name];
  if (!make) throw new Error(`OPERATIONS_DEPLOYER=${name} is not a deployer here: none is built yet (roadmap CHG-013), so deploying is unavailable. Unset OPERATIONS_DEPLOYER.`);
  return make({ host });
}
