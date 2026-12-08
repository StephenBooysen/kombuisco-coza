// The sample story's designs (Phase 16c): PRD-027's design, whose stories the lifecycle story has as items. PRD-031
// starts Design from its Product handoff, so it has none. A test fixture (CHG-019): KombuisCo itself never writes it. Its
// times are written as if "now" were the story's ANCHOR (as the lifecycle story has it); writing them moves them all by
// the same amount, so "drafted yesterday" stays true.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
const ANCHOR = '2026-10-09T10:00:00.000Z';
const ISO = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z/g;

/** Writes the sample designs (items/<itemId>/design.md) into the Design section's store. */
export async function writeDesignStory(store, { now = new Date().toISOString() } = {}) {
  const entries = await fs.readdir(DATA_DIR, { recursive: true, withFileTypes: true });
  const files = entries.filter((e) => e.isFile()).map((e) => path.relative(DATA_DIR, path.join(e.parentPath, e.name)).split(path.sep)).sort();
  const shift = new Date(now).getTime() - new Date(ANCHOR).getTime();
  for (const segments of files) {
    const text = await fs.readFile(path.join(DATA_DIR, ...segments), 'utf8');
    await store.writeText(segments, text.replace(ISO, (iso) => new Date(new Date(iso).getTime() + shift).toISOString()));
  }
  return files.length;
}
