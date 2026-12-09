// Paths in the factory folder. Every record is named by its path relative to the folder, with forward slashes
// ("products/delivery/epics/EP-031-same-day-delivery-slots/epic.md"). Each segment is checked the way the FsStore
// pattern does (CLAUDE.md), and the resolved path must stay inside the folder.
import path from 'node:path';
import { invalid } from './errors.js';

const SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

// The store's own hidden folder (id counters): never indexed, never served.
export const STATE_DIR = '.kombuisco';

/** Splits and checks a relative path; returns its segments. `internal` also allows the store's own `.kombuisco/`. */
export function segments(rel, { internal = false } = {}) {
  const parts = String(rel ?? '').split('/');
  for (const [i, s] of parts.entries()) {
    if (internal && i === 0 && s === STATE_DIR && parts.length > 1) continue;
    if (!SEGMENT.test(s) || s.includes('..')) throw invalid(`Not a valid path in the factory folder: ${JSON.stringify(rel)}`);
  }
  return parts;
}

/** The absolute path of `rel` under `root` (a folder, or a layout with areas: layout.js). */
export function resolve(root, rel, options) {
  if (root && typeof root === 'object') return root.full(rel, options);
  const full = path.resolve(root, ...segments(rel, options));
  if (!full.startsWith(path.resolve(root) + path.sep)) throw invalid('That path is outside the factory folder.');
  return full;
}

/** The relative, forward-slash path of an absolute path under `root`, or null when it is outside. */
export function relative(root, full) {
  if (root && typeof root === 'object') return root.rel(full);
  const rel = path.relative(path.resolve(root), full);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null;
  return rel.split(path.sep).join('/');
}

/** A short, safe slug for a file name: "Same-day delivery slots" becomes "same-day-delivery-slots". */
export function slug(text, max = 48) {
  const s = String(text ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/, '');
  return s || 'untitled';
}

/** Which kind of file the store reads: settings are YAML, every other record markdown (APP-1). */
export function kindOf(rel) {
  if (/\.ya?ml$/i.test(rel)) return 'yaml';
  if (/\.md$/i.test(rel)) return 'md';
  return null;
}

/** Files the index and the watcher never read: lock files, temporary files, anything hidden. */
export function isIgnored(rel) {
  return rel.split('/').some((s) => s.startsWith('.')) || /\.lock$/.test(rel) || /\.tmp-[0-9a-f]+$/.test(rel);
}
