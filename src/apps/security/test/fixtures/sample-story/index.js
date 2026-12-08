// The sample story's Security side: PRD-031 "Same-day delivery slots" as Security sees it: two findings, and the
// policies that name the story's people, repositories and security teammates. A test fixture (CHG-019): KombuisCo itself
// never writes it. Times are written relative to the moment of writing ({{ago:3d}}, {{in:11d}}), so "fix by in 11
// days" is true on any day.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const STORY = { id: 'PRD-031', title: 'Same-day delivery slots: its findings' };
const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
const UNIT_MS = { m: 60_000, h: 3_600_000, d: 86_400_000 };

/** Replaces the story's relative times with ISO times around `now`. */
export function placeTimes(text, now) {
  return text
    .replace(/\{\{ago:(\d+)([mhd])\}\}/g, (_, n, unit) => new Date(now.getTime() - Number(n) * UNIT_MS[unit]).toISOString())
    .replace(/\{\{in:(\d+)([mhd])\}\}/g, (_, n, unit) => new Date(now.getTime() + Number(n) * UNIT_MS[unit]).toISOString())
    .replace(/\{\{month-start\}\}/g, `${now.toISOString().slice(0, 7)}-01T00:00:00.000Z`);
}

/** Writes the story into the app's store, over its defaults where both have a file. */
export async function writeSecurityStory(store, { now = new Date() } = {}) {
  const at = new Date(now);
  const entries = await fs.readdir(DATA_DIR, { recursive: true, withFileTypes: true });
  const files = entries.filter((e) => e.isFile()).map((e) => path.relative(DATA_DIR, path.join(e.parentPath, e.name)).split(path.sep)).sort();
  for (const segments of files) await store.writeText(segments, placeTimes(await fs.readFile(path.join(DATA_DIR, ...segments), 'utf8'), at));
  return files.length;
}
