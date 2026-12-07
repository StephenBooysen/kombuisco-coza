// Helpers for writing the sample story (a test fixture, CHG-019): its "now", moving its times to the moment of
// writing, and listing a folder's files.
import fs from 'node:fs/promises';
import path from 'node:path';

/** The sample story's "now": every time in it is written as if it were this moment (a Friday, 10:00 UTC). */
export const ANCHOR = '2026-10-09T10:00:00.000Z';

const ISO = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z/g;
const UNIT_MS = { m: 60_000, h: 3_600_000, d: 86_400_000 };

/** Moves every ISO time in `text` by the distance from `anchor` to `now`. */
export function moveTimes(text, anchor, now) {
  const shift = new Date(now).getTime() - new Date(anchor).getTime();
  return text.replace(ISO, (iso) => new Date(new Date(iso).getTime() + shift).toISOString());
}

/** Replaces relative times ({{ago:3d}}, {{in:11d}}, {{month-start}}) with ISO times around `now`. */
export function placeTimes(text, now) {
  const at = new Date(now);
  return text
    .replace(/\{\{ago:(\d+)([mhd])\}\}/g, (_, n, unit) => new Date(at.getTime() - Number(n) * UNIT_MS[unit]).toISOString())
    .replace(/\{\{in:(\d+)([mhd])\}\}/g, (_, n, unit) => new Date(at.getTime() + Number(n) * UNIT_MS[unit]).toISOString())
    .replace(/\{\{month-start\}\}/g, `${at.toISOString().slice(0, 7)}-01T00:00:00.000Z`);
}

/** Every file under `dir`, as path segments relative to it, sorted. */
export async function filesUnder(dir) {
  const entries = await fs.readdir(dir, { recursive: true, withFileTypes: true }).catch(() => []);
  return entries
    .filter((e) => e.isFile())
    .map((e) => path.relative(dir, path.join(e.parentPath, e.name)).split(path.sep))
    .sort((a, b) => a.join('/').localeCompare(b.join('/')));
}
