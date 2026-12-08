// CHG-009: the product has no mock integrations. KombuisCo's host tests and the Playwright server hand the host these
// fakes (createApp({ adapters })), each kept with its app's tests, so the stories that scan, test in environments,
// provision, deploy and monitor still run offline. A real start passes none, and each feature shows as Unavailable.
import { createMockScanner } from '../../src/apps/security/test/fixtures/fake-scanner.js';
import { createMockRunner } from '../../src/apps/factory/quality/test/fixtures/fake-runner.js';
import { createMockProvisioner } from '../../src/apps/infrastructure/test/fixtures/fake-provisioner.js';
import { createMockDeployer } from '../../src/apps/operations/test/fixtures/fake-deployer.js';
import { createMockMonitor } from '../../src/apps/operations/test/fixtures/fake-monitor.js';
import { createSimulator } from './teams-simulator.js';

/** Fresh fakes for one app start. `provisionStepMs`: the fake provisioner's pause per 10% of a run (0: at once). */
export function fakeAdapters({ provisionStepMs = 0 } = {}) {
  return {
    scanner: createMockScanner(),
    testRunner: createMockRunner(),
    provisioner: createMockProvisioner({ stepMs: provisionStepMs }),
    // Factories: the Operations app hands each what it needs (its host, its store).
    deployer: ({ host }) => createMockDeployer({ host }),
    monitor: ({ store }) => createMockMonitor({ store }),
    // The host's Teams simulator (/dev/teams, dev sign-in only), built from the host's own parts.
    teamsSimulator: (deps) => createSimulator(deps),
  };
}
