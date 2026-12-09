// K09: the Product app's catalogue (`product/catalogue.yaml`, NooblyJS Phase 17) into the portfolio layer, once (owner
// decision, 2026-12-09: import once, then retire the old Portfolios page). Its strategic themes, portfolios, value
// streams, products and portfolio epics become records, and the objectives the old page showed (CHG-018) goals; the documents people wrote for a portfolio, a value stream or a
// portfolio epic become the record's body. Nothing in the Product app's files is changed: the older pages (ideas,
// specs, the board) keep reading the catalogue until K10 moves them.
//
// It runs at a start, after the Product app has brought its catalogue up to date, and never again once it has run
// (`.kombuisco/imports/catalogue`). A factory that already has portfolios or themes is not imported into.
import fs from 'node:fs/promises';
import path from 'node:path';
import yaml from 'js-yaml';
import { resolve, slug, STATE_DIR } from '../store/paths.js';
import { atomicWrite } from '../store/store.js';
import { parseMarkdown } from '../store/frontmatter.js';
import { productPath } from './routes.js';
import { DEFAULTS, isProductKey, keyFrom } from './rules.js';

const MARKER = `${STATE_DIR}/imports/catalogue`;
const NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;
const same = (a, b) => String(a ?? '').toLowerCase() === String(b ?? '').toLowerCase();

/** A number and its unit from a reading such as "14%" or "3.5 h": { value, unit }, value null when it has none. */
export function readingOf(text) {
  if (typeof text === 'number') return { value: text, unit: '' };
  const m = /^\s*([-+]?\d+(?:\.\d+)?)\s*(.*)$/.exec(String(text ?? '').replace(/,/g, ''));
  return m ? { value: Number(m[1]), unit: m[2].trim() } : { value: null, unit: '' };
}

/** An objective's key result as a goal's: measure, baseline (its start), target, current (its latest reading), unit. */
function keyResultOf(kr) {
  const start = readingOf(kr.start);
  const target = readingOf(kr.target);
  const latest = (Array.isArray(kr.readings) ? kr.readings : []).filter((r) => r?.value != null).at(-1);
  const current = latest ? readingOf(latest.value) : { value: null };
  const unit = target.unit || start.unit;
  return {
    measure: String(kr.measure),
    ...(start.value != null ? { baseline: start.value } : {}),
    ...(target.value != null ? { target: target.value } : {}),
    current: current.value,
    ...(unit ? { unit } : {}),
  };
}

/**
 * @returns {Promise<{ imported: boolean, reason?: string, counts?: object }>}
 */
export async function importCatalogue({ store, index, ids, clock, layout, log = console, actor = 'kombuisco' }) {
  const marker = resolve(layout, MARKER, { internal: true });
  if (await fs.stat(marker).then(() => true, () => false)) return { imported: false, reason: 'already imported' };
  const done = async (result) => {
    await atomicWrite(marker, `${clock.iso()} ${JSON.stringify(result)}\n`);
    return result;
  };
  const dir = layout.dirOf('product');
  const text = dir ? await fs.readFile(path.join(dir, 'catalogue.yaml'), 'utf8').catch(() => null) : null;
  if (text == null) return { imported: false, reason: 'no catalogue' }; // the Product app may not have started yet
  if (index.list({ types: ['portfolio', 'theme'] }).length) return done({ imported: false, reason: 'the portfolio layer already has records' });
  let doc;
  try {
    doc = yaml.load(text, { schema: yaml.CORE_SCHEMA }) ?? {};
  } catch (err) {
    log.warn?.(`kombuisco: the catalogue could not be read, so it was not imported: ${err.message}`);
    return { imported: false, reason: 'unreadable catalogue' };
  }
  const list = (k) => (Array.isArray(doc[k]) ? doc[k].filter((x) => x && typeof x === 'object' && x.name) : []);
  if (!['themes', 'portfolios', 'valueStreams', 'products'].some((k) => list(k).length)) return done({ imported: false, reason: 'the catalogue is empty' });

  const at = clock.iso();
  const opts = { actor, source: 'system', event: 'record.imported', detail: { from: 'product/catalogue.yaml' } };
  const stamp = { created_at: at, created_by: actor, updated_at: at, updated_by: actor, imported_from: 'catalogue' };
  /** The body of the document the Product app kept for a portfolio, value stream or portfolio epic, or ''. */
  const bodyOf = async (folder, id) => {
    if (!id || !/^[A-Za-z0-9_-]+$/.test(String(id))) return '';
    const raw = await fs.readFile(path.join(dir, folder, `${id}.md`), 'utf8').catch(() => null);
    if (raw == null) return '';
    try {
      return parseMarkdown(raw, `${folder}/${id}.md`).body ?? '';
    } catch {
      return '';
    }
  };
  const numbered = async (type, folder, prefix, title, data, body = '') => {
    const id = await ids.next(prefix);
    return store.create(`product/${folder}/${id}-${slug(title)}.md`, { id, type, title, ...data, ...stamp }, body, opts);
  };

  const counts = { portfolios: 0, themes: 0, value_streams: 0, products: 0, portfolio_epics: 0, goals: 0 };
  const portfolioId = new Map(); // name (lower case) → PF id
  for (const p of list('portfolios')) {
    const rec = await numbered('portfolio', 'portfolios', 'PF', String(p.name), { description: p.description ?? undefined, legacy_id: p.id ?? undefined }, await bodyOf('portfolios', p.id));
    portfolioId.set(String(p.name).toLowerCase(), rec.id);
    counts.portfolios += 1;
  }
  const pf = (name) => (name ? portfolioId.get(String(name).toLowerCase()) ?? null : null);

  for (const t of list('themes')) {
    const supports = list('portfolios').filter((p) => (p.themes ?? []).some((x) => same(x, t.name))).map((p) => pf(p.name)).filter(Boolean);
    // No measures came with it, so it starts Proposed: a theme is Active once it has one (R2.1).
    await numbered('theme', 'themes', 'TH', String(t.name), { status: 'proposed', success: t.description ?? undefined, measures: [], supports });
    counts.themes += 1;
  }

  // Products first, so the value streams' steps can name them.
  const productId = new Map(); // name (lower case) → product id
  const keys = new Set(index.list({ types: ['product'] }).map((e) => e.data.key).filter(Boolean));
  for (const p of list('products')) {
    let id = slug(String(p.name), 32);
    const existing = index.get(id);
    if (existing?.type === 'product') {
      // A product the factory already has (moved from its own folder): it joins its portfolio if it has none.
      if (!existing.data.portfolio && pf(p.portfolio)) {
        const now = await store.read(existing.path);
        await store.update(existing.path, (cur) => ({ data: { ...cur.data, portfolio: pf(p.portfolio), updated_at: at, updated_by: actor } }), { ifMatch: String(now.revision), ...opts });
      }
      productId.set(String(p.name).toLowerCase(), id);
      continue;
    }
    for (let n = 2; index.get(id) || !NAME.test(id); n++) id = `${slug(String(p.name), 28)}-${n}`;
    const key = isProductKey(p.jiraProject) && !keys.has(p.jiraProject) ? p.jiraProject : keyFrom(p.name, keys);
    keys.add(key);
    const repositories = Array.isArray(p.repositories) ? p.repositories.map(String).filter(Boolean) : [];
    await store.create(productPath(id), {
      id, type: 'product', title: String(p.name), key, ...DEFAULTS.product, description: p.description ?? undefined,
      portfolio: pf(p.portfolio) ?? undefined, gates: {}, teammates: [],
      integrations: {
        ...(p.jiraProject ? { jira: { project: String(p.jiraProject) } } : {}),
        ...(repositories.length ? { bitbucket: { repositories } } : {}),
      },
      ...stamp,
    }, '', opts);
    productId.set(String(p.name).toLowerCase(), id);
    counts.products += 1;
  }

  const streamId = new Map(); // name (lower case) → VS id
  for (const v of list('valueStreams')) {
    const portfolio = pf(v.portfolio);
    if (!portfolio) continue; // a stream belongs to a portfolio (R3.1): one with none stays in the catalogue
    const delivering = list('products').filter((p) => same(p.valueStream, v.name) && same(p.portfolio, v.portfolio)).map((p) => productId.get(String(p.name).toLowerCase())).filter(Boolean);
    const rec = await numbered('value-stream', 'value-streams', 'VS', String(v.name), {
      portfolio, legacy_id: v.id ?? undefined,
      // The catalogue had no steps: one step holds the products it said deliver the stream, for a person to split.
      steps: delivering.length ? [{ name: `[PLACEHOLDER: the steps of ${v.name}]`, products: delivering }] : [],
    }, await bodyOf('value-streams', v.id));
    streamId.set(String(v.name).toLowerCase(), rec.id);
    counts.value_streams += 1;
  }

  for (const e of (Array.isArray(doc.epics) ? doc.epics : []).filter((x) => x?.kind === 'portfolio-epic' && /^PEPIC-\d+$/.test(String(x.id)))) {
    const portfolio = pf(e.portfolio);
    if (!portfolio || index.get(e.id)) continue;
    await store.create(`product/portfolio-epics/${e.id}-${slug(String(e.name ?? e.id))}.md`, {
      id: e.id, type: 'portfolio-epic', title: String(e.name ?? e.id), stage: 'captured', portfolio,
      themes: [], value_streams: e.valueStream && streamId.get(String(e.valueStream).toLowerCase()) ? [streamId.get(String(e.valueStream).toLowerCase())] : [],
      products: [], outcomes: [], leading_indicators: [], ...stamp,
    }, await bodyOf('portfolio-epics', e.id), opts);
    counts.portfolio_epics += 1;
  }
  // CHG-018's objectives (`objectives/OBJ-NN.md`) were the old page's goals: each becomes a goal of its portfolio, its key
  // results with their start, target and latest reading.
  for (const name of (await fs.readdir(path.join(dir, 'objectives')).catch(() => [])).filter((n) => /^OBJ-[\w-]+\.md$/.test(n)).sort()) {
    let o;
    try {
      o = parseMarkdown(await fs.readFile(path.join(dir, 'objectives', name), 'utf8'), `objectives/${name}`);
    } catch {
      continue;
    }
    const d = o.data ?? {};
    const portfolio = pf(d.portfolio);
    if (!portfolio || !d.title) continue;
    await numbered('goal', 'goals', 'GOAL', String(d.title), {
      portfolio, owner: d.owner ?? undefined, legacy_id: d.id ?? name.replace(/\.md$/, ''), period: d.horizon ? String(d.horizon) : undefined,
      key_results: (Array.isArray(d.keyResults) ? d.keyResults : []).filter((kr) => kr?.measure).map(keyResultOf),
    }, o.body ?? '');
    counts.goals += 1;
  }
  log.info?.(`kombuisco: imported the Product catalogue into the portfolio layer (K09): ${Object.entries(counts).map(([k, n]) => `${n} ${k.replace(/_/g, ' ')}`).join(', ')}`);
  return done({ imported: true, counts });
}
