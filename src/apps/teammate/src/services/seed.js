// Writes the Teammates workspace's default files on first run: the settings, the models and the skills library. Nobody
// is hired, so there are no timesheets, schedules, invoices or board posts (CHG-019). A test run's host may hand in the
// sample story (host.sampleStory.teammates, test/fixtures/sample-story/), written after the defaults.
import { SETTINGS, SETTINGS_BODY, MODELS, MODELS_BODY, SKILLS } from '../config/seed-data.js';
import { isoDate } from '../utils/dates.js';
import { slugify } from '../utils/ids.js';

/**
 * Writes the defaults when the workspace has no settings yet (or always, with `force`), then the `story` if given.
 * @returns {Promise<boolean>} whether anything was written
 */
export async function ensureSeeded(store, repos, { today = isoDate(), boardNow = Date.now(), force = false, story = null } = {}) {
  if (!force && (await store.exists(['config', 'settings.md']))) return false;

  await store.writeDoc(['config', 'settings.md'], SETTINGS, SETTINGS_BODY);
  await store.writeDoc(['config', 'models.md'], MODELS, MODELS_BODY);

  const library = new Map();
  for (const s of SKILLS) {
    const id = slugify(s.name);
    library.set(s.name, { id, name: s.name, description: s.description });
    await store.writeDoc(['skills', `${id}.md`], { id, name: s.name, description: s.description, featured: s.featured }, s.instructions);
  }

  if (story) await story({ store, repos, library, today, boardNow });
  return true;
}
