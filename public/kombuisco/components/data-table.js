// <kr-data-table density="comfortable|compact">: a table at row padding --kr-row-y, tabular figures, hover and selected
// tint (brief §7). Narrow containers scroll sideways inside a focusable region, and columns marked `hideNarrow` hide.
// .data = { caption, columns: [{ key, label, kind: 'text'|'mono'|'money'|'status'|'link', align, hideNarrow }],
//           rows: [{ id, ...cells }], selected }
// A cell is a string or number; a link cell is { text, href }; a status cell is { status, label }.
import { KrElement, define } from '../lib/base.js';
import { esc, money, safeUrl } from '../lib/format.js';
import { pill } from './status-pill.js';

export const TAG = 'kr-data-table';

function cell(col, v) {
  if (v === null || v === undefined || v === '') return '<span class="cap">—</span>';
  if (col.kind === 'status') return pill(v.status ?? v, v.label);
  if (col.kind === 'link' || (typeof v === 'object' && v.href)) return `<a class="rowlink" href="${esc(safeUrl(v.href))}">${esc(v.text ?? v.href)}</a>`;
  if (col.kind === 'money') return esc(money(v));
  if (col.kind === 'mono') return `<span class="mono">${esc(v)}</span>`;
  return esc(typeof v === 'object' ? (v.text ?? '') : v);
}

export function render({ d, density }) {
  const cols = d.columns ?? [];
  const head = cols.map((c) => `<th scope="col" class="${c.align === 'right' || c.kind === 'money' ? 'r' : ''}${c.hideNarrow ? ' hn' : ''}">${esc(c.label)}</th>`).join('');
  const rows = (d.rows ?? []).map((r) => `<tr${r.id !== undefined && r.id === d.selected ? ' class="sel" aria-current="true"' : ''}>${cols.map((c, i) => {
    const tag = i === 0 ? 'th scope="row"' : 'td';
    const cls = `${c.align === 'right' || c.kind === 'money' ? 'r' : ''}${c.hideNarrow ? ' hn' : ''}`;
    return `<${tag} class="${cls}">${cell(c, r[c.key])}</${i === 0 ? 'th' : 'td'}>`;
  }).join('')}</tr>`).join('');
  const label = d.caption ?? 'Table';
  return `<div class="wrap" part="table" role="region" aria-label="${esc(label)}" tabindex="0"><table class="t${density === 'compact' ? ' compact' : ''}">`
    + `<caption class="${d.showCaption ? 'cap cpt' : 'sr'}">${esc(label)}</caption><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

export class KrDataTable extends KrElement {
  static attrs = ['density'];
  static css = `:host { display: block; container-type: inline-size; }
.wrap { overflow-x: auto; border-radius: 12px; }
.t { width: 100%; border-collapse: collapse; font: var(--kr-type-table); font-variant-numeric: tabular-nums; }
.t th, .t td { text-align: left; }
.t thead th { font: var(--kr-type-caption); color: var(--kr-muted); padding: 12px 16px; border-bottom: 1px solid var(--kr-border); white-space: nowrap; }
.t tbody th, .t td { padding: var(--kr-row-y) 16px; border-bottom: 1px solid var(--kr-divider); vertical-align: middle; font-weight: 400; }
.t tbody th { font-weight: 600; }
.t.compact tbody th, .t.compact td { padding-top: 7px; padding-bottom: 7px; }
.t tbody tr:last-child th, .t tbody tr:last-child td { border-bottom: 0; }
.t tbody tr:hover, .t tr.sel { background: var(--kr-selected); }
.t .r { text-align: right; }
.cpt { text-align: left; padding: 0 16px 8px; }
@container (max-width: 560px) { .hn { display: none; } .t thead th, .t tbody th, .t td { padding-left: 12px; padding-right: 12px; } }`;
  static render = render;
  model() { return { d: this.data ?? {}, density: this.attr('density') }; }
}

define(TAG, KrDataTable);
