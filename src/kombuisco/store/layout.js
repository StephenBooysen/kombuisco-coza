// Where the factory core's records are (K09). Most live in the factory folder (`system/kombuisco/`). An **area** is a
// folder outside it whose named parts the core also keeps, through the same store library, index, watcher and event
// log: the Product capability folder's portfolio layer (`data/product/`: products, strategic themes, value streams,
// portfolios, goals, initiatives and portfolio epics; owner decision, 2026-12-09).
//
// A path in an area is written with the area's name first: `product/portfolios/PF-001-digital.md` is the file
// `portfolios/PF-001-digital.md` in the Product folder. Only the area's parts belong to the core: everything else in
// that folder is the Product app's (catalogue.yaml, specs/, ideas/ …), which the core never reads, indexes, watches or
// writes. A file in a part that names no record type (a document the Product app wrote before K09) is left alone too.
import path from 'node:path';
import { segments } from './paths.js';
import { invalid } from './errors.js';

/** The Product folder's parts the core keeps (K09 design, Record types and folders). */
export const PRODUCT_PARTS = Object.freeze([
  'products', 'themes', 'value-streams', 'portfolios', 'goals', 'initiatives', 'portfolio-epics',
  'products.yaml', 'themes.yaml', 'portfolios.yaml',
]);

const inside = (dir, full) => {
  const rel = path.relative(dir, full);
  return rel && !rel.startsWith('..') && !path.isAbsolute(rel) ? rel.split(path.sep) : null;
};

/**
 * @param {string} root                         the factory folder
 * @param {Record<string, { dir?: string, parts: string[] }>} [areas]
 *   each area's folder (by default `<root>/<name>`, so a core started on its own keeps the same paths) and parts
 */
export function createLayout(root, areas = {}) {
  const base = path.resolve(root);
  const list = Object.entries(areas).map(([name, a]) => ({ name, dir: path.resolve(a.dir ?? path.join(base, name)), parts: new Set(a.parts ?? []) }));
  const byName = new Map(list.map((a) => [a.name, a]));

  /** The absolute path of `rel`; refuses a path in an area outside its parts, and one that leaves its folder. */
  function full(rel, options) {
    const parts = segments(rel, options);
    const area = byName.get(parts[0]);
    if (area) {
      if (parts.length < 2 || !area.parts.has(parts[1])) throw invalid(`${rel} is not one of the factory's parts of the ${area.name} folder (${[...area.parts].join(', ')}).`);
      const out = path.resolve(area.dir, ...parts.slice(1));
      if (!out.startsWith(area.dir + path.sep)) throw invalid('That path is outside the factory folder.');
      return out;
    }
    const out = path.resolve(base, ...parts);
    if (!out.startsWith(base + path.sep)) throw invalid('That path is outside the factory folder.');
    return out;
  }

  /** The forward-slash path of an absolute path, or null when it is not one of the core's. */
  function rel(fullPath) {
    const resolved = path.resolve(fullPath);
    for (const a of list) {
      const parts = inside(a.dir, resolved);
      if (parts) return a.parts.has(parts[0]) ? [a.name, ...parts].join('/') : null;
    }
    const parts = inside(base, resolved);
    // A folder in the factory folder named like an area is the area's (its default place), never the factory's.
    if (!parts || byName.has(parts[0])) return null;
    return parts.join('/');
  }

  return {
    root: base,
    areas: list.map((a) => ({ name: a.name, dir: a.dir, parts: [...a.parts] })),
    full,
    rel,
    /** The folders to walk and watch: the factory folder, then each area's folder. */
    dirs: () => [base, ...list.map((a) => a.dir)],
    /** The area a path is in, or null. */
    areaOf: (r) => byName.get(String(r).split('/')[0])?.name ?? null,
    /** The area folder named `name`, or null. */
    dirOf: (name) => byName.get(name)?.dir ?? null,
    /** A top-level folder of the factory folder that is an area's default place (walked as the area). */
    isAreaName: (name) => byName.has(name),
  };
}

/** The layout of `root`: itself when it already is one, else the factory folder with no areas. */
export const layoutOf = (root) => (root && typeof root === 'object' ? root : createLayout(root));
