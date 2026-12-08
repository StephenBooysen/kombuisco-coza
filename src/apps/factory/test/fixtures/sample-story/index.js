// The seed story's Software Factory side, a test fixture (CHG-019): KombuisCo itself never writes it. The Factory's seed()
// calls it (host.sampleStory.factory) after the sections have written their defaults, in a test run only.
//
//   demo-repo.js   the web-storefront demo repository, repos.yaml that names it, and the scripted agents (./scripts/)
//   samples.js     STORY-027-1's application architecture, test runs and defects (./samples/)
import { seedDemo } from './demo-repo.js';
import { seedSamples } from './samples.js';

export { seedDemo, ensureDemoRepo, DEMO_REPO } from './demo-repo.js';
export { seedSamples } from './samples.js';

/**
 * Writes the Factory's part of the story into its folder. Whatever is already there is left alone.
 * @param {{ env: NodeJS.ProcessEnv, dataDir: string, now?: () => number, log?: { info?: Function } }} options
 */
export async function writeFactoryStory({ env, dataDir, now = () => Date.now(), log = {} }) {
  const made = seedDemo(env);
  if (made.created || made.wrote.length) log.info?.(`factory: wrote the sample story's demo repository (${made.repo})`);
  const samples = seedSamples(dataDir, { now });
  if (samples.length) log.info?.(`factory: wrote ${samples.length} sample engineering and test file(s)`);
}
