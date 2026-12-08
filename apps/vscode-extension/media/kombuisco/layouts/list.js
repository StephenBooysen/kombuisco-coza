// The list layout (K08, R3.1, R3.4, R4.2): every list screen's toolbar (filter pills with counts, search, saved views,
// the list / board / timeline toggle), its body in the chosen view, and its loading, empty and error states from
// <kr-state>. A list of 50 rows or more draws compact. Saved views are kept per person and list in this browser.
// The layout decides nothing about the data: the page hands it rows (load), how to filter them, and how each view
// draws a row. Its words come from copy.yaml through `t` (layouts.list.*). Built on the kr- elements only, so the
// extensions can use it too.
import { esc, safeUrl } from '../lib/format.js';
import { pill } from '../components/status-pill.js';
import '../components/list-toolbar.js';
import '../components/data-table.js';
import '../components/kanban.js';
import '../components/state.js';

export const COMPACT_AT = 50;
const VIEWS_KEY = (personId, listId) => `kombuis.views.${personId ?? 'anyone'}.${listId}`;

/** The saved views of one list for one person: [{ id, label, pressed, q, mode }]. */
export function readViews(personId, listId, storage = globalThis.localStorage) {
  try {
    const list = JSON.parse(storage?.getItem(VIEWS_KEY(personId, listId)) ?? '[]');
    return Array.isArray(list) ? list.filter((v) => v && typeof v.id === 'string' && typeof v.label === 'string') : [];
  } catch {
    return [];
  }
}

export function writeViews(personId, listId, views, storage = globalThis.localStorage) {
  try { storage?.setItem(VIEWS_KEY(personId, listId), JSON.stringify(views)); } catch { /* lasts for this page */ }
}

/** Words any field of a row contains, for the list's search box. */
export const defaultSearch = (row, q) => {
  const words = String(q).toLowerCase().split(/\s+/).filter(Boolean);
  const text = Object.values(row).filter((v) => typeof v === 'string' || typeof v === 'number').join(' ').toLowerCase();
  return words.every((w) => text.includes(w));
};

/** The rows a view shows: every pressed filter must hold (filters in the same `group` are alternatives), then the search. */
export function applyView(rows, { filters = [], pressed = [], q = '', search = defaultSearch } = {}) {
  const on = filters.filter((f) => pressed.includes(f.id));
  const groups = new Map();
  for (const f of on) {
    const key = f.group ?? f.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(f);
  }
  let out = rows;
  for (const alternatives of groups.values()) out = out.filter((r) => alternatives.some((f) => f.test(r)));
  if (String(q).trim()) out = out.filter((r) => search(r, q));
  return out;
}

/** The timeline view: rows grouped by month of their date, oldest first; rows with no date last. Pure. */
export function renderTimeline(rows, { item, dateOf, t }) {
  const months = new Map();
  const undated = [];
  for (const r of rows) {
    const d = dateOf(r);
    const at = d ? new Date(d) : null;
    if (!at || Number.isNaN(at.getTime())) { undated.push(r); continue; }
    const key = at.toISOString().slice(0, 7);
    if (!months.has(key)) months.set(key, { label: at.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }), rows: [] });
    months.get(key).rows.push(r);
  }
  const sections = [...months.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, m]) => m);
  if (undated.length) sections.push({ label: t('layouts.list.no_date'), rows: undated });
  const entry = (r) => {
    const it = item(r);
    const title = it.href ? `<a href="${esc(safeUrl(it.href))}">${esc(it.title)}</a>` : esc(it.title);
    return `<li class="kl-tl__item"><span class="kl-tl__dot" aria-hidden="true"></span><span class="kl-tl__id">${esc(it.id ?? '')}</span><span class="kl-tl__title">${title}</span>${it.meta ? `<span class="kl-tl__meta">${esc(it.meta)}</span>` : ''}${it.status ? pill(it.status, it.statusLabel) : ''}</li>`;
  };
  return `<div class="kl-tl">${sections.map((s) => `<section class="kl-tl__month"><h3 class="kl-tl__label">${esc(s.label)}</h3><ol class="kl-tl__list">${s.rows.map(entry).join('')}</ol></section>`).join('')}</div>`;
}

/**
 * Mounts a list into `host`.
 * @param {HTMLElement} host
 * @param {object} o
 * @param {string} o.id                      the list's key (saved views are kept under it)
 * @param {Function} o.t                     the words (copy.yaml): t('layouts.list.search')
 * @param {(o: { signal?: AbortSignal }) => Promise<object[]>} o.load
 * @param {string[]} [o.modes]               which of list, board, timeline this list offers
 * @param {{ id, label, test, group? }[]} [o.filters]
 * @param {{ caption, columns, row(r) }} [o.table]            the list view (kr-data-table)
 * @param {{ columns: { id, name }[], columnOf(r), card(r) }} [o.board]   the board view (kr-kanban)
 * @param {{ dateOf(r), item(r) }} [o.timeline]
 * @param {{ heading, body }} o.empty        what will appear here and who fills it
 * @param {string} [o.personId]
 * @param {() => string} [o.density]         the person's density setting
 * @param {AbortSignal} [o.signal]
 */
export function mountList(host, o) {
  const { id, t, load, filters = [], table, board, timeline, empty, personId, search = defaultSearch, signal } = o;
  const modes = (o.modes ?? ['list']).filter((m) => (m === 'list' && table) || (m === 'board' && board) || (m === 'timeline' && timeline));
  const s = { rows: null, error: null, pressed: [], q: '', mode: modes[0] ?? 'list', view: '', views: readViews(personId, id) };

  host.innerHTML = `<div class="kl" data-list="${esc(id)}"><div class="kl__bar"><kr-list-toolbar class="kl__toolbar"></kr-list-toolbar>`
    + `<button class="kr-btn kl__save" type="button" data-action="save-view">${esc(t('layouts.list.save_view'))}</button></div>`
    + `<form class="kl__name" hidden><label>${esc(t('layouts.list.save_view_name'))}<input name="name" maxlength="60" required></label>`
    + `<button class="kr-btn kr-btn--primary" type="submit">${esc(t('layouts.list.save_view'))}</button></form>`
    + `<p class="kl__said kr-sr" role="status"></p><div class="kl__body"></div></div>`;
  const toolbar = host.querySelector('kr-list-toolbar');
  const body = host.querySelector('.kl__body');
  const nameForm = host.querySelector('.kl__name');

  const visible = () => applyView(s.rows ?? [], { filters, pressed: s.pressed, q: s.q, search });

  function drawToolbar() {
    const rows = s.rows ?? [];
    toolbar.data = {
      filters: filters.map((f) => ({ id: f.id, label: f.label, count: rows.filter(f.test).length, pressed: s.pressed.includes(f.id) })),
      search: { placeholder: t('layouts.list.search'), value: s.q },
      savedViews: s.views.length ? [{ id: '', label: t('layouts.list.saved_all') }, ...s.views] : [],
      savedView: s.view,
      modes: modes.length > 1 ? modes : [],
      mode: s.mode,
    };
  }

  function state(kind, heading, text) {
    const el = document.createElement('kr-state');
    el.setAttribute('kind', kind);
    if (heading) el.setAttribute('heading', heading);
    if (text) el.setAttribute('body', text);
    if (kind === 'loading') el.setAttribute('label', t('layouts.list.loading'));
    if (kind === 'error') el.setAttribute('action', t('layouts.list.retry'));
    return el;
  }

  function drawBody() {
    body.replaceChildren();
    if (s.error) return body.append(state('error', t('layouts.list.error_heading'), s.error.message || t('layouts.list.error_body')));
    if (s.rows === null) return body.append(state('loading'));
    if (!s.rows.length) return body.append(state('empty', empty?.heading ?? t('layouts.list.empty_heading'), empty?.body));
    const rows = visible();
    if (!rows.length) return body.append(state('empty', t('layouts.list.filtered_heading'), t('layouts.list.filtered_body')));
    const compact = rows.length >= COMPACT_AT || o.density?.() === 'compact';
    body.dataset.density = compact ? 'compact' : 'comfortable';
    if (s.mode === 'board') {
      const el = document.createElement('kr-kanban');
      el.setAttribute('label', board.label ?? table?.caption ?? id);
      if (board.foldEmpty) el.setAttribute('fold-empty', '');
      el.data = { columns: board.columns.map((c) => ({ id: c.id, name: c.name, cards: rows.filter((r) => board.columnOf(r) === c.id).map(board.card) })) };
      body.append(el);
    } else if (s.mode === 'timeline') {
      body.innerHTML = renderTimeline(rows, { item: timeline.item, dateOf: timeline.dateOf, t });
    } else {
      const el = document.createElement('kr-data-table');
      if (compact) el.setAttribute('density', 'compact');
      el.data = { caption: table.caption, columns: table.columns, rows: rows.map(table.row) };
      body.append(el);
    }
    const count = document.createElement('p');
    count.className = 'kl__count';
    count.textContent = t('layouts.list.rows', { n: rows.length });
    body.append(count);
  }

  const draw = () => { drawToolbar(); drawBody(); };

  async function reload() {
    s.error = null;
    if (s.rows === null) drawBody();
    try {
      const rows = await load({ signal });
      if (signal?.aborted) return;
      s.rows = Array.isArray(rows) ? rows : [];
    } catch (err) {
      if (err?.name === 'AbortError') return;
      s.error = err;
    }
    draw();
  }

  host.addEventListener('kr-filter', (e) => {
    s.pressed = e.detail.pressed ? [...new Set([...s.pressed, e.detail.id])] : s.pressed.filter((x) => x !== e.detail.id);
    s.view = '';
    draw();
  }, { signal });
  host.addEventListener('kr-search', (e) => { s.q = e.detail.value; s.view = ''; drawBody(); }, { signal });
  host.addEventListener('kr-view', (e) => { s.mode = e.detail.mode; drawBody(); }, { signal });
  host.addEventListener('kr-retry', () => { s.rows = null; reload(); }, { signal });
  host.addEventListener('kr-saved-view', (e) => {
    s.view = e.detail.id;
    const v = s.views.find((x) => x.id === s.view);
    s.pressed = v ? v.pressed.filter((p) => filters.some((f) => f.id === p)) : [];
    s.q = v?.q ?? '';
    if (v?.mode && modes.includes(v.mode)) s.mode = v.mode;
    draw();
  }, { signal });
  host.addEventListener('click', (e) => {
    if (!e.target.closest('[data-action="save-view"]')) return;
    nameForm.hidden = !nameForm.hidden;
    if (!nameForm.hidden) nameForm.querySelector('input').focus();
  }, { signal });
  nameForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const label = String(new FormData(nameForm).get('name') ?? '').trim();
    if (!label) return;
    const view = { id: `v${Date.now().toString(36)}`, label, pressed: [...s.pressed], q: s.q, mode: s.mode };
    s.views = [...s.views.filter((v) => v.label !== label), view];
    writeViews(personId, id, s.views);
    s.view = view.id;
    nameForm.reset();
    nameForm.hidden = true;
    host.querySelector('.kl__said').textContent = t('layouts.list.save_view_saved', { name: label });
    drawToolbar();
    host.querySelector('[data-action="save-view"]').focus();
  }, { signal });

  drawToolbar();
  reload();
  return { reload, get rows() { return s.rows; }, get mode() { return s.mode; } };
}
