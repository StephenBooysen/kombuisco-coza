// <kr-kanban fold-empty label="The line">: columns on a sunken ground with a name and a count (brief §7). With
// `fold-empty`, an empty column folds to a 42 px vertical strip (as on The line).
// .data = { columns: [{ id, name, cards: [{ id, title, href, meta, status, statusLabel }] }] }
import { KrElement, define } from '../lib/base.js';
import { esc, safeUrl } from '../lib/format.js';
import { pill } from './status-pill.js';

export const TAG = 'kr-kanban';

export function render({ d, foldEmpty, label }) {
  const cols = (d.columns ?? []).map((c) => {
    const n = (c.cards ?? []).length;
    const folded = foldEmpty && n === 0;
    const cards = (c.cards ?? []).map((k) => `<li class="kc"><span class="mono id">${esc(k.id)}</span>`
      + `${k.href ? `<a class="rowlink" href="${esc(safeUrl(k.href))}">${esc(k.title)}</a>` : `<span class="rowlink">${esc(k.title)}</span>`}`
      + `${k.meta ? `<span class="cap">${esc(k.meta)}</span>` : ''}${k.status ? `<span>${pill(k.status, k.statusLabel)}</span>` : ''}</li>`).join('');
    return `<section class="col${folded ? ' folded' : ''}" aria-label="${esc(c.name)}, ${n} ${n === 1 ? 'card' : 'cards'}">`
      + `<h3 class="ch"><span class="nm">${esc(c.name)}</span><span class="cnt num">${n}</span></h3>`
      + (folded ? '' : `<ul class="cards">${cards}</ul>`) + '</section>';
  }).join('');
  return `<div class="board" part="board" role="region" aria-label="${esc(label)}" tabindex="0">${cols}</div>`;
}

export class KrKanban extends KrElement {
  static attrs = ['fold-empty', 'label'];
  static css = `:host { display: block; }
.board { display: flex; gap: 12px; overflow-x: auto; padding-bottom: 6px; align-items: flex-start; border-radius: 16px; }
.col { flex: 0 0 272px; background: var(--kr-sunken); border: 1px solid var(--kr-border); border-radius: 16px; padding: 12px; display: flex; flex-direction: column; gap: 10px; min-height: 120px; }
.ch { margin: 0; display: flex; align-items: center; gap: 8px; font: 700 14px/1.2 var(--kr-font-body); }
.cnt { margin-left: auto; min-width: 22px; height: 20px; padding: 0 7px; border-radius: 999px; background: var(--kr-neutral-soft); color: var(--kr-neutral-soft-text);
  font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; }
.cards { display: flex; flex-direction: column; gap: 8px; }
.kc { background: var(--kr-surface); border: 1px solid var(--kr-border); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 4px; }
.id { font-size: 12px; color: var(--kr-muted); }
.col.folded { flex: 0 0 42px; width: 42px; padding: 12px 0; align-items: center; }
.col.folded .ch { writing-mode: vertical-rl; transform: rotate(180deg); gap: 10px; }
.col.folded .cnt { margin-left: 0; }`;
  static render = render;
  model() { return { d: this.data ?? {}, foldEmpty: this.flag('fold-empty'), label: this.attr('label', 'Board') }; }
}

define(TAG, KrKanban);
