// The seed: the files in src/seed/data, copied into DATA_DIR where they are missing. They are the system files Kombuis
// needs to run: access roles and permissions, the work roles, the hosted apps, budgets, guardrails, model routes, and
// empty lists to fill in (base images, environments, secrets, the chat scripts). Existing files are never overwritten,
// so seeding is idempotent and safe on a data folder people use: every start writes what is missing.
//
// There is no sample content (CHG-019). People, teams, items and history come from people using Kombuis. The Acme
// Retail story the tests run on is a test fixture (test/fixtures/sample-story/), handed to createApp() by the tests.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

export const SEED_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');

/** The seven folders of a data folder, one per capability (CLAUDE.md, "Data folder layout"). */
export const CAPABILITY_FOLDERS = Object.freeze(['product', 'design', 'build', 'operations', 'security', 'teams', 'system']);

async function* walk(dir, prefix = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const e of entries) {
    if (e.isDirectory()) yield* walk(path.join(dir, e.name), [...prefix, e.name]);
    else if (e.isFile()) yield [...prefix, e.name];
  }
}

/**
 * Writes the seed files that are missing from the store's root. Returns the paths it wrote, relative to the root.
 * `reset` empties DATA_DIR first (npm run seed:clear).
 * @param {import('nooblyjs-core/src/store/fs-store.js').FsStore} store  rooted at DATA_DIR
 */
export async function seedFiles(store, { reset = false } = {}) {
  if (reset) {
    // Remove the contents, not the folder itself: it may be a mount point.
    for (const name of await fs.readdir(store.root).catch(() => [])) {
      await fs.rm(path.join(store.root, name), { recursive: true, force: true });
    }
  }
  return seedDefaults(store);
}

/**
 * The system files Kombuis needs to run, written where they are missing (deleted, or added by a later version). Never
 * overwrites a file. Returns the paths it wrote.
 */
export async function seedDefaults(store) {
  const written = [];
  for await (const segments of walk(SEED_DIR)) {
    if (await store.exists(segments)) continue;
    await store.writeText(segments, await fs.readFile(path.join(SEED_DIR, ...segments), 'utf8'));
    written.push(segments.join('/'));
  }
  return written;
}

/** Makes any of the seven capability folders that is missing from `dir`. Returns the ones it made. */
export async function ensureCapabilityFolders(dir) {
  const made = [];
  for (const name of CAPABILITY_FOLDERS) {
    const folder = path.join(dir, name);
    const exists = await fs.stat(folder).then((s) => s.isDirectory(), (err) => (err.code === 'ENOENT' ? false : Promise.reject(err)));
    if (exists) continue;
    await fs.mkdir(folder, { recursive: true });
    made.push(name);
  }
  return made;
}

/**
 * True when none of the seven capability folders has anything in it: a first start. Anything else at the top of the
 * folder is not data: a data folder that is also a git repository keeps its .git, README and setup scripts there, and
 * still starts fresh when its data has been deleted.
 */
export async function isFreshDataDir(dir) {
  for (const name of CAPABILITY_FOLDERS) {
    // A file where a folder should be is something too.
    const empty = await isEmptyDir(path.join(dir, name)).catch((err) => (err.code === 'ENOTDIR' ? false : Promise.reject(err)));
    if (!empty) return false;
  }
  return true;
}

/**
 * What a data folder that is not new is missing, written at every start: any system file that is missing
 * (seedDefaults), and permissions added to roles.yaml since (granted as the seed grants them; existing permissions are
 * never changed). Returns what it added.
 */
export async function seedMissing(store) {
  const added = await seedDefaults(store);
  const roles = await store.readYaml(['system', 'access', 'roles.yaml']);
  if (roles?.permissions) {
    const seed = yaml.load(await fs.readFile(path.join(SEED_DIR, 'system', 'access', 'roles.yaml'), 'utf8'), { schema: yaml.CORE_SCHEMA });
    const missing = Object.keys(seed.permissions).filter((p) => !(p in roles.permissions));
    if (missing.length) {
      // Appended as text, so the file's comments stay.
      const text = await store.readText(['system', 'access', 'roles.yaml']);
      const lines = missing.map((p) => `  ${p}: [${seed.permissions[p].join(', ')}]`);
      await store.writeText(['system', 'access', 'roles.yaml'], insertPermissions(text, lines));
      added.push(...missing.map((p) => `system/access/roles.yaml#${p}`));
    }
  }
  return added;
}

/** Adds lines at the end of the `permissions:` block of roles.yaml text. */
function insertPermissions(text, lines) {
  const all = text.split(/\r?\n/);
  const start = all.findIndex((l) => /^permissions:\s*$/.test(l));
  if (start < 0) return `${text.trimEnd()}\npermissions:\n${lines.join('\n')}\n`;
  let end = start + 1;
  while (end < all.length && (/^\s+\S/.test(all[end]) || all[end].trim() === '')) end++;
  while (end > start + 1 && all[end - 1].trim() === '') end--;
  all.splice(end, 0, ...lines);
  return all.join('\n');
}

/** True when the folder has nothing in it yet (or is not there). */
export async function isEmptyDir(dir, { ignore = [] } = {}) {
  const names = await fs.readdir(dir).catch((err) => (err.code === 'ENOENT' ? [] : Promise.reject(err)));
  return names.filter((n) => !ignore.includes(n)).length === 0;
}
