// The stand-in NooblyJS host the tests run on is the standalone host (src/services/standalone-host.js), whose hostFor()
// here also carries the sample story (CHG-019: a test fixture, ./sample-story/), as NooblyJS's does in a test run.
import { createHost as createStandaloneHost } from '../../src/services/standalone-host.js';
import { writeTeammatesStory } from './sample-story/index.js';

export * from '../../src/services/standalone-host.js';

/** The standalone host, with the sample story on every app's host. */
export async function createHost(options) {
  const h = await createStandaloneHost(options);
  const hostFor = h.hostFor;
  h.hostFor = (o) => ({ ...hostFor.call(h, o), sampleStory: { teammates: writeTeammatesStory } });
  return h;
}
