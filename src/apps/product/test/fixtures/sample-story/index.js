// The sample story's Product side: PRD-031 "Same-day delivery slots" (product.md §7), with its portfolios, value
// streams, objectives, specs, ideas, signals, drafts, architecture, UX and UI. A test fixture (CHG-019): KombuisCo itself
// never writes it. The files are laid out exactly like data/product/, so they read as they will appear; writing them
// replaces the app's defaults where both have a file (the catalogue, the budget, the standards).
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const STORY = { id: 'PRD-031', title: 'Same-day delivery slots' };
const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');

/** Every file of the story, as path segments relative to the story folder. */
async function storyFiles() {
  const entries = await fs.readdir(DATA_DIR, { recursive: true, withFileTypes: true });
  return entries
    .filter((e) => e.isFile())
    .map((e) => path.relative(DATA_DIR, path.join(e.parentPath, e.name)).split(path.sep))
    .sort((a, b) => a.join('/').localeCompare(b.join('/')));
}

/** Writes the story into the Product app's store (rooted at data/product/). */
export async function writeProductStory(store) {
  const files = await storyFiles();
  for (const segments of files) await store.writeText(segments, await fs.readFile(path.join(DATA_DIR, ...segments), 'utf8'));
  return files.length;
}
