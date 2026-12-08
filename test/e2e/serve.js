// Starts NooblyJS for the e2e tests on a fresh temp DATA_DIR, with the stub apps enabled. Playwright runs it as its
// webServer. Settings come from the environment Playwright passes (they win over .env).
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { loadConfig } from '../../src/config.js';
import { createApp } from '../../app.js';
import { seedFiles } from '../../src/seed/index.js';
import { writeHostStory, sampleStory } from '../fixtures/sample-story/index.js';
import { pinClock } from '../helpers.js';
import { fakeAdapters } from '../fixtures/adapters.js';

const require = createRequire(import.meta.url);
const { FsStore } = require('nooblyjs-core/src/store/fs-store.js');

// The Software Factory is always hosted: the Product Factory is its Product section (/product) since 2026-10-19.
// Infrastructure only for its story (E2E_INFRA): hosted, it adds two approvals to Stevie's list, and the Home specs
// count the Phase 2 story's four.
// No e2e run calls a model: with the mock, agents answer from their scripts (tech.md §11).
process.env.AI_PROVIDER = 'mock';

const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'noobly-e2e-'));
const store = new FsStore(dataDir);
// On the seed story's weekday, whatever day the run is (BUG-001): the dev clock is moved there before NooblyJS starts.
// CHG-019: Kombuis writes no sample content; the stories run on the Acme Retail story, a test fixture.
const now = await pinClock(store);
await seedFiles(store);
await writeHostStory(store, { now });
// BUG-008: the host reads system/config/hosted-apps.yaml; the old config/ path left the e2e host on the default apps.
await store.writeYaml(['system', 'config', 'hosted-apps.yaml'], {
  apps: [
    { package: 'nooblyjs-ai-product', mountPath: '/product', enabled: true },
    { package: 'nooblyjs-ai-design', mountPath: '/design', enabled: true },
    { package: 'nooblyjs-ai-factory', mountPath: '/factory', enabled: true },
    { package: 'nooblyjs-ai-infrastructure', mountPath: '/infrastructure', enabled: process.env.E2E_INFRA === 'true' },
    { package: 'nooblyjs-ai-teammate', mountPath: '/teammates', enabled: true },
    { path: 'test/fixtures/hello-app', mountPath: '/hello', enabled: true },
    { path: 'test/fixtures/throwing-app', mountPath: '/throwing', enabled: true },
  ],
});

const config = loadConfig({ ...process.env, DATA_DIR: dataDir });
// CHG-009: the product has no mock integrations; the end-to-end stories run on the tests' fakes.
const noobly = await createApp({ config, adapters: fakeAdapters({ provisionStepMs: Number(process.env.INFRA_MOCK_STEP_MS ?? 0) || 0 }), sampleStory });
const server = noobly.app.listen(config.port, config.host, () => console.log(`e2e NooblyJS on http://${config.host}:${config.port} (data: ${dataDir})`));
const stop = async () => {
  server.close();
  await noobly.close();
  await fs.rm(dataDir, { recursive: true, force: true }).catch(() => {});
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
