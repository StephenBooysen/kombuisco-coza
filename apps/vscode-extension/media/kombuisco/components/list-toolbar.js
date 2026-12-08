// <kr-list-toolbar>: the toolbar on every list (brief §7, §14: filters, saved views and the view toggle work):
// filter pills with counts, search, a saved-views select and the view toggle (List, Board, Timeline, Graph, Cards).
// Fires kr-filter { id, pressed }, kr-search { value }, kr-saved-view { id } and kr-view { mode }.
// .data = { filters: [{ id, label, count, pressed }], search: { placeholder, value }, savedViews: [{ id, label }],
//           savedView, modes: ['list', 'board', ...], mode }
import { KrElement, define } from '../lib/base.js';
import { esc } from '../lib/format.js';
import { icon } from '../icons.js';

export const TAG = 'kr-list-toolbar';
export const MODES = { list: { label: 'List', icon: 'list' }, board: { label: 'Board', icon: 'board' }, timeline: { label: 'Timeline', icon: 'timeline' },
  graph: { label: 'Graph', icon: 'link' }, cards: { label: 'Cards', icon: 'copy' } };

export function render({ d }) {
  const filters = (d.filters ?? []).map((f) => `<button class="btn btn-sm fp" type="button" data-action="filter" data-id="${esc(f.id)}" data-key="f-${esc(f.id)}" aria-pressed="${f.pressed ? 'true' : 'false'}">`
    + `${esc(f.label)}${f.count !== undefined ? `<span class="cnt num">${esc(f.count)}</span>` : ''}</button>`).join('');
  const search = d.search === false ? '' : `<label class="search"><span class="sr">Search</span><span class="ic">${icon('search', { size: 16 })}</span>`
    + `<input class="in" type="search" data-key="search" placeholder="${esc(d.search?.placeholder ?? 'Search')}" value="${esc(d.search?.value ?? '')}"></label>`;
  const saved = (d.savedViews ?? []).length
    ? `<label class="saved"><span class="sr">Saved view</span><select class="in" data-key="saved">${d.savedViews.map((v) => `<option value="${esc(v.id)}"${v.id === d.savedView ? ' selected' : ''}>${esc(v.label)}</option>`).join('')}</select></label>` : '';
  const modes = (d.modes ?? ['list', 'board']).filter((m) => MODES[m]);
  const toggle = modes.length > 1 ? `<div class="seg" role="group" aria-label="View">${modes.map((m) => `<button type="button" data-action="view" data-mode="${m}" data-key="v-${m}" aria-pressed="${m === (d.mode ?? modes[0]) ? 'true' : 'false'}" aria-label="${MODES[m].label}">`
    + `${icon(MODES[m].icon, { size: 16 })}<span class="ml" aria-hidden="true">${MODES[m].label}</span></button>`).join('')}</div>` : '';
  return `<div class="tb" part="toolbar"><div class="filters" role="group" aria-label="Filters">${filters}</div><div class="tools">${search}${saved}${toggle}</div></div>`;
}

export class KrListToolbar extends KrElement {
  static css = `:host { display: block; container-type: inline-size; }
.tb { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.filters { display: flex; gap: 6px; flex-wrap: wrap; }
.fp { border-radius: var(--kr-radius-round); }
.fp[aria-pressed="true"] { background: var(--kr-ink); color: var(--kr-on-ink); border-color: var(--kr-ink); }
.cnt { min-width: 20px; height: 20px; padding: 0 6px; border-radius: 999px; background: var(--kr-neutral-soft); color: var(--kr-neutral-soft-text);
  font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; }
.fp[aria-pressed="true"] .cnt { background: var(--kr-on-ink); color: var(--kr-ink); }
.tools { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.search { position: relative; display: block; }
.search .ic { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--kr-muted); display: inline-flex; }
.search .in { min-height: 36px; padding: 6px 12px 6px 34px; width: 220px; background: var(--kr-sunken); font-size: 14px; }
.saved .in { min-height: 36px; padding: 6px 10px; width: auto; font-size: 14px; }
@container (max-width: 560px) {
  .tools { width: 100%; }
  .search { flex: 1; } .search .in { width: 100%; }
  .ml { display: none; }
}`;
  static render = render;
  model() { return { d: this.data ?? {} }; }

  onAction(action, el) {
    const d = this.data ?? {};
    if (action === 'filter') {
      const f = (d.filters ?? []).find((x) => x.id === el.dataset.id);
      if (!f) return;
      f.pressed = !f.pressed;
      this.update();
      this.emit('kr-filter', { id: f.id, pressed: f.pressed });
    }
    if (action === 'view') {
      d.mode = el.dataset.mode;
      this.update();
      this.emit('kr-view', { mode: d.mode });
    }
  }

  onInput(e) {
    if (e.target.dataset.key === 'search') {
      if (this.data?.search) this.data.search.value = e.target.value;
      this.emit('kr-search', { value: e.target.value });
    }
  }

  onChange(e) {
    if (e.target.dataset.key === 'saved') {
      if (this.data) this.data.savedView = e.target.value;
      this.emit('kr-saved-view', { id: e.target.value });
    }
  }
}

define(TAG, KrListToolbar);
