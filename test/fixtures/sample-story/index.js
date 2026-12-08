// The Acme Retail sample story, "PRD-031 Same-day delivery slots": the data the tests run on. A test fixture only
// (CHG-019): KombuisCo never writes sample content. The tests write the host's part with writeHostStory() before KombuisCo
// starts, and hand `sampleStory` to createApp({ sampleStory }), which passes it to the lifecycle engine, the factory
// core and each hosted app (host.sampleStory); each writes its own part when its folder is new, after its defaults.
//
//   data/              the host's files, laid out like DATA_DIR: the people, teams, platform repositories, the chat and
//                      Teams scripts, the work roles with their first-week tasks (written over the defaults)
//   activity.yaml      the story's Activity events
//   metrics-history.js the history behind Home · Metrics
//   workflows/         the lifecycle engine's items and approvals (workflows.js)
//   each app's part    src/apps/<app>/test/fixtures/sample-story/ (its own tests use it too)
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { daySegments } from '../../../src/util/dates.js';
import { seedMetricsHistory } from './metrics-history.js';
import { writeWorkflowsStory } from './workflows.js';
import { writeKombuisCoStory } from './kombuisco.js';
import { filesUnder } from './times.js';
import { writeProductStory } from '../../../src/apps/product/test/fixtures/sample-story/index.js';
import { writeDesignStory } from '../../../src/apps/design/test/fixtures/sample-story/index.js';
import { writeSecurityStory } from '../../../src/apps/security/test/fixtures/sample-story/index.js';
import { writeInfrastructureStory } from '../../../src/apps/infrastructure/test/fixtures/sample-story/index.js';
import { writeQualityStory } from '../../../src/apps/factory/quality/test/fixtures/sample-story/index.js';
import { writeFactoryStory } from '../../../src/apps/factory/test/fixtures/sample-story/index.js';
import { writeTeammatesStory } from '../../../src/apps/teammate/test/fixtures/sample-story/index.js';

export { ANCHOR, moveTimes, placeTimes } from './times.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const STORY_DATA = path.join(HERE, 'data');
const ACTIVITY_FILE = path.join(HERE, 'activity.yaml');

/**
 * Writes the host's part of the story into a data folder (an FsStore rooted at DATA_DIR): its files (over the
 * defaults), the Activity history, this month's spend and the metrics history. Returns the paths it wrote.
 */
export async function writeHostStory(store, { now = new Date().toISOString() } = {}) {
  const written = [];
  for (const segments of await filesUnder(STORY_DATA)) {
    await store.writeText(segments, await fs.readFile(path.join(STORY_DATA, ...segments), 'utf8'));
    written.push(segments.join('/'));
  }
  written.push(...await writeActivity(store, { now }));
  written.push(...await writeSpend(store, { now }));
  written.push(...await seedMetricsHistory(store, { now }));
  return written;
}

/**
 * The story's Activity history (activity.yaml), appended to system/events/ when there are no events yet. Its times
 * are moved so the story's "now" is the moment of writing. Returns the day files it wrote.
 */
export async function writeActivity(store, { now = new Date().toISOString() } = {}) {
  if (await store.exists(['system', 'events'])) return [];
  const story = yaml.load(await fs.readFile(ACTIVITY_FILE, 'utf8'), { schema: yaml.CORE_SCHEMA });
  const shift = new Date(now).getTime() - new Date(story.anchor).getTime();
  const days = new Set();
  for (const [i, event] of story.events.entries()) {
    const at = new Date(new Date(event.at).getTime() + shift).toISOString();
    const segments = ['system', 'events', ...daySegments(at)];
    await store.appendYaml(segments, { id: `evt_seed${String(i + 1).padStart(2, '0')}`, type: event.type, at, actor: event.actor ?? null, payload: { ...event.payload, sampleData: true } });
    days.add(segments.join('/'));
  }
  return [...days];
}

// The story's spend for the month so far (Platform → Settings → Budgets), in USD per system. Spread over the days
// before today, so today starts at nothing and no daily cap is already reached.
const SAMPLE_SPEND = { teammates: 1816, product: 412, factory: 366, knowledge: 96 };

/** This month's spend ledger (system/platform/spend/YYYY-MM.yaml) with the story's numbers, when there is none yet. */
export async function writeSpend(store, { now = new Date().toISOString() } = {}) {
  if (await store.exists(['system', 'platform', 'spend'])) return [];
  const month = now.slice(0, 7);
  const today = Number(now.slice(8, 10));
  const earlier = Array.from({ length: today - 1 }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  const days = {};
  for (const [system, amount] of Object.entries(SAMPLE_SPEND)) {
    // On the 1st there are no earlier days: the month's sample goes on today, except the Software Factory's, whose
    // cap is daily.
    const spread = earlier.length ? earlier : system === 'factory' ? [] : [now.slice(0, 10)];
    spread.forEach((day, i) => {
      const share = Math.round((amount / spread.length) * 100) / 100;
      const last = i === spread.length - 1;
      const value = last ? Math.round((amount - share * (spread.length - 1)) * 100) / 100 : share;
      days[day] ??= { systems: {}, routes: {} };
      days[day].systems[system] = value;
    });
  }
  const segments = ['system', 'platform', 'spend', `${month}.yaml`];
  await store.writeYaml(segments, { month, sampleData: true, days, reached: {} });
  return [segments.join('/')];
}

/**
 * What createApp({ sampleStory }) hands on: each part's writer, by the name it is asked for by (host.sampleStory.<name>).
 * A writer is (store, { now, ... }) => Promise; the app calls it after writing its defaults into its new folder.
 */
export const sampleStory = Object.freeze({
  workflows: writeWorkflowsStory,
  kombuisco: writeKombuisCoStory,
  product: writeProductStory,
  design: writeDesignStory,
  security: writeSecurityStory,
  infrastructure: writeInfrastructureStory,
  quality: writeQualityStory,
  factory: writeFactoryStory,
  teammates: writeTeammatesStory,
});
