// Product Studio's portfolio layer (Kombuis K09): what its pages share. Every page reads its records from the Factory
// API (/v1: products, themes, value streams, portfolios, goals, initiatives, portfolio epics) and its words from
// copy.yaml (`portfolio.*`, through ctx.t). Nothing on these pages is hardcoded content (owner rule, 2026-12-08).
// What a page offers follows the frame's permissions (`ctx.can('draft')` to change records, as the Product app's other
// pages); the Factory API decides each write by the factory's own roles (access.yaml), and its refusal is shown.
import { v1, ProblemError } from '/js/frame/v1.js';
import { esc } from '/kombuisco/lib/format.js';

export { esc };
export const enc = encodeURIComponent;
export const BASE = '/product';

/** The page's words: w('portfolios.title'), w('rows', { n }). */
export const wordsOf = (ctx) => (key, vars) => ctx.t(`portfolio.${key}`, vars);

/** One record and its revision: { data, etag }. */
export const read = (path, { query, signal } = {}) => v1('GET', path, { query, signal });
/** A write: POST or PATCH with the revision read (If-Match). Returns { data, etag }. */
export const write = (method, path, { body, etag, signal } = {}) => v1(method, path, { body, signal, headers: etag ? { 'If-Match': etag } : {} });
/** Every record of a list (up to 200: the API's largest page). */
export const all = async (path, { query = {}, signal } = {}) => ((await v1('GET', path, { query: { limit: 200, ...query }, signal })).data?.items ?? []);

/** What went wrong, in the API's words (RFC 9457 detail), for a person to act on. */
export const problemText = (err) => (err instanceof ProblemError ? err.problem?.detail || err.message : err?.message ?? String(err));
export const isAbort = (err) => err?.name === 'AbortError';

/** A whole number as money, or the placeholder when there is none. */
export const money = (n, none = '') => (Number(n) > 0 ? `$${Math.round(Number(n)).toLocaleString('en-US')}` : none);
export const percent = (fraction) => (fraction == null ? '' : `${Math.round(Number(fraction) * 100)}%`);

/** Lines of a textarea, or ids of a comma list, without blanks. */
export const lines = (text) => String(text ?? '').split('\n').map((s) => s.trim()).filter(Boolean);
export const ids = (text) => String(text ?? '').split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);

/** The five tabs of the Portfolios page (the design's Portfolios · Strategic themes · Value streams · Epics · Products). */
export const TABS = [
  { key: 'portfolios', path: '/portfolios' },
  { key: 'themes', path: '/themes' },
  { key: 'value-streams', path: '/value-streams' },
  { key: 'epics', path: '/portfolio-epics' },
  { key: 'products', path: '/products' },
];

export function tabsHtml(w, current) {
  return `<nav class="pl-tabs" aria-label="${esc(w('tabs.label'))}">${TABS.map((t) => `<a class="pl-tab" href="${BASE}${t.path}"${t.key === current ? ' aria-current="page"' : ''}>${esc(w(`tabs.${t.key}`))}</a>`).join('')}</nav>`;
}

/** The page's head: its title, the line under it, and its actions (already HTML). */
export function headHtml({ title, lead = '', actions = '', eyebrow = '' }) {
  return `<header class="pl-head"><div>${eyebrow ? `<p class="pl-eyebrow">${eyebrow}</p>` : ''}<h1 class="pl-title">${esc(title)}</h1>${lead ? `<p class="pl-lead">${esc(lead)}</p>` : ''}</div>${actions ? `<div class="pl-actions">${actions}</div>` : ''}</header>`;
}

export const button = (label, attrs = '', kind = '') => `<button type="button" class="kr-btn${kind ? ` kr-btn--${kind}` : ''}" ${attrs}>${esc(label)}</button>`;
export const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;

/**
 * A form field. type: text, textarea, number, select, checks (several of options), date.
 * options: [{ value, label }]. value: the current value (a list for checks).
 */
export function field({ name, label, type = 'text', value = '', options = [], hint = '', required = false, readOnly = false, min, step, rows = 3, placeholder = '' }) {
  const id = `pl-${name.replace(/[^a-z0-9]+/gi, '-')}-${Math.random().toString(36).slice(2, 7)}`;
  const described = hint ? ` aria-describedby="${id}-hint"` : '';
  const hintHtml = hint ? `<span class="pl-hint" id="${id}-hint">${esc(hint)}</span>` : '';
  const common = `id="${id}" name="${esc(name)}"${required ? ' required' : ''}${readOnly ? ' readonly' : ''}${described}${placeholder ? ` placeholder="${esc(placeholder)}"` : ''}`;
  if (type === 'checks') {
    const chosen = new Set(Array.isArray(value) ? value : []);
    const boxes = options.length
      ? options.map((o) => `<label class="pl-check"><input type="checkbox" name="${esc(name)}" value="${esc(o.value)}"${chosen.has(o.value) ? ' checked' : ''}${readOnly ? ' disabled' : ''}> ${esc(o.label)}</label>`).join('')
      : `<span class="pl-muted">${esc(hint || '')}</span>`;
    return `<fieldset class="pl-field pl-field--checks"><legend>${esc(label)}</legend><div class="pl-checks">${boxes}</div>${options.length ? hintHtml : ''}</fieldset>`;
  }
  let control;
  if (type === 'textarea') control = `<textarea ${common} rows="${rows}">${esc(value ?? '')}</textarea>`;
  else if (type === 'select') {
    control = `<select ${common}${readOnly ? ' disabled' : ''}>${options.map((o) => `<option value="${esc(o.value)}"${String(o.value) === String(value ?? '') ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
  } else control = `<input ${common} type="${type}" value="${esc(value ?? '')}"${min != null ? ` min="${min}"` : ''}${step != null ? ` step="${step}"` : ''}>`;
  return `<div class="pl-field"><label for="${id}">${esc(label)}${required ? ' <span aria-hidden="true">*</span>' : ''}</label>${control}${hintHtml}</div>`;
}

/** A form's values: one value a name, a list for checkboxes. Empty text is left out (null when `blanks`). */
export function readForm(form, { blanks = false } = {}) {
  const out = {};
  for (const el of form.elements) {
    if (!el.name || el.disabled || el.type === 'submit' || el.type === 'button') continue;
    if (el.type === 'checkbox') {
      out[el.name] ??= [];
      if (el.checked) out[el.name].push(el.value);
      continue;
    }
    const v = el.value.trim();
    if (v === '') { if (blanks) out[el.name] = null; continue; }
    out[el.name] = el.type === 'number' ? Number(v) : v;
  }
  return out;
}

/** A line under a form or a section that says what happened, read out by screen readers. */
export function say(host, text, tone = 'info') {
  const el = host.querySelector('[data-say]');
  if (!el) return;
  el.textContent = text;
  el.dataset.tone = tone;
}
export const sayHtml = () => '<p class="pl-say" data-say role="status" aria-live="polite"></p>';

/** The loading, empty and error states of <kr-state>, as HTML. */
export const stateHtml = (kind, heading = '', body = '', label = '') => `<kr-state kind="${kind}"${heading ? ` heading="${esc(heading)}"` : ''}${body ? ` body="${esc(body)}"` : ''}${label ? ` label="${esc(label)}"` : ''}></kr-state>`;

/** A page that loads, then draws; a failure shows the error state with its reason. */
export async function loadInto(view, ctx, w, load, draw) {
  view.innerHTML = stateHtml('loading', '', '', w('loading'));
  try {
    const data = await load();
    if (!ctx.isCurrent()) return;
    draw(data);
  } catch (err) {
    if (isAbort(err) || !ctx.isCurrent()) return;
    view.innerHTML = stateHtml('error', w('error_heading'), problemText(err));
  }
}

/** Options for a select from records: [{ value: id, label: title }], with an empty first option when `none`. */
export const optionsOf = (records, none = null) => [...(none != null ? [{ value: '', label: none }] : []), ...records.map((r) => ({ value: r.id, label: r.title ?? r.id }))];

/** A record's title by id from a list, or the id. */
export const titleIn = (records, id) => records.find((r) => r.id === id)?.title ?? id;

/** A progress meter: a bar with its percentage, for key results, measures and initiatives. */
export function meterHtml(fraction, label) {
  const pct = fraction == null ? null : Math.max(0, Math.min(100, Math.round(Number(fraction) * 100)));
  return `<div class="pl-meter" role="meter" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="100"${pct == null ? '' : ` aria-valuenow="${pct}"`}><span class="pl-meter__bar"><span class="pl-meter__fill" style="width:${pct ?? 0}%"></span></span><span class="pl-meter__value">${pct == null ? '–' : `${pct}%`}</span></div>`;
}

/** The record id a legacy catalogue id was imported as (pfl_digital → PF-001), or null. */
export async function importedAs(path, legacyId, signal) {
  if (/^[A-Z]+-\d+$/.test(legacyId)) return null;
  const items = await all(path, { signal }).catch(() => []);
  return items.find((r) => r.legacy_id === legacyId)?.id ?? null;
}
