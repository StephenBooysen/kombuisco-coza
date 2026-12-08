// The seed story's Test section side: the test analysis of STORY-027-1 (CHG-008's sample, the section's since 16d). A
// test fixture (CHG-019): KombuisCo itself never writes it. Its times are written as if "now" were the story's ANCHOR and
// moved to the moment of writing.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
const ANCHOR = '2026-10-09T10:00:00.000Z';
const ISO = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z/g;

/** Writes the sample test analysis into the Test section's store. */
export async function writeQualityStory(store, { now = new Date().toISOString() } = {}) {
  const shift = new Date(now).getTime() - new Date(ANCHOR).getTime();
  const names = (await fs.readdir(path.join(DATA_DIR, 'test-analysis'))).filter((n) => n.endsWith('.md')).sort();
  for (const name of names) {
    const text = await fs.readFile(path.join(DATA_DIR, 'test-analysis', name), 'utf8');
    await store.writeText(['test-analysis', name], text.replace(ISO, (iso) => new Date(new Date(iso).getTime() + shift).toISOString()));
  }
  return names.length;
}
