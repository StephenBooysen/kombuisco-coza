// <kr-diff-viewer mode="inline|split">: a code diff, an infrastructure plan or a document change (brief §7). The header
// has the file name and an Inline / Side-by-side toggle (fires kr-mode). Lines: added (teal tint), removed (danger tint),
// changed (amber tint); each also carries a +, − or ~ marker and a word for screen readers. Narrow containers always show
// inline.
// .data = { file, lines: [{ type: 'ctx'|'add'|'del'|'chg', old, new, text, was }] }   (chg: `was` is the old text)
import { KrElement, define } from '../lib/base.js';
import { esc } from '../lib/format.js';

export const TAG = 'kr-diff-viewer';
export const MODES = ['inline', 'split'];
const MARK = { add: ['+', 'added'], del: ['−', 'removed'], chg: ['~', 'changed'], ctx: [' ', ''] };

function inlineRows(lines) {
  return lines.map((l) => {
    const t = MARK[l.type] ? l.type : 'ctx';
    const [m, word] = MARK[t];
    const text = t === 'chg' ? `${l.was ?? ''} → ${l.text ?? ''}` : (l.text ?? '');
    return `<tr class="${t}"><td class="ln num">${esc(l.old ?? '')}</td><td class="ln num">${esc(l.new ?? '')}</td>`
      + `<td class="mk" aria-hidden="true">${m}</td><td class="code">${word ? `<span class="sr">${word}: </span>` : ''}<span class="tx">${esc(text)}</span></td></tr>`;
  }).join('');
}

function splitRows(lines) {
  return lines.map((l) => {
    const t = MARK[l.type] ? l.type : 'ctx';
    const left = t === 'add' ? '' : (t === 'chg' ? l.was : l.text) ?? '';
    const right = t === 'del' ? '' : l.text ?? '';
    const lc = t === 'add' ? 'empty' : t === 'ctx' ? 'ctx' : t;
    const rc = t === 'del' ? 'empty' : t === 'ctx' ? 'ctx' : t;
    const lw = t === 'del' ? 'removed' : t === 'chg' ? 'changed from' : '';
    const rw = t === 'add' ? 'added' : t === 'chg' ? 'changed to' : '';
    return `<tr><td class="ln num">${esc(l.old ?? '')}</td><td class="code ${lc}">${lw && left !== '' ? `<span class="sr">${lw}: </span>` : ''}<span class="tx">${esc(left)}</span></td>`
      + `<td class="ln num">${esc(l.new ?? '')}</td><td class="code ${rc}">${rw && right !== '' ? `<span class="sr">${rw}: </span>` : ''}<span class="tx">${esc(right)}</span></td></tr>`;
  }).join('');
}

export function render({ d, mode }) {
  const lines = d.lines ?? [];
  const counts = { add: 0, del: 0, chg: 0 };
  lines.forEach((l) => { if (counts[l.type] !== undefined) counts[l.type] += 1; });
  const sumText = `${counts.add} added · ${counts.del} removed${counts.chg ? ` · ${counts.chg} changed` : ''}`;
  const toggle = `<div class="seg" role="group" aria-label="Diff layout">`
    + `<button type="button" data-action="mode" data-mode="inline" data-key="m-inline" aria-pressed="${mode === 'inline'}">Inline</button>`
    + `<button type="button" data-action="mode" data-mode="split" data-key="m-split" aria-pressed="${mode === 'split'}">Side-by-side</button></div>`;
  const table = (cls, rows) => `<div class="scroll ${cls}" role="region" aria-label="${esc(d.file ?? 'Diff')}" tabindex="0"><table class="diff"><caption class="sr">${esc(`${d.file ?? 'Diff'}: ${sumText}`)}</caption><tbody>${rows}</tbody></table></div>`;
  return `<section class="card dv mode-${mode}" part="diff" aria-label="${esc(d.file ?? 'Diff')}">`
    + `<header class="hd"><span class="mono file">${esc(d.file ?? '')}</span><span class="cap sum">${esc(sumText)}</span>${toggle}</header>`
    + `${table('inline', inlineRows(lines))}${mode === 'split' ? table('split', splitRows(lines)) : ''}</section>`;
}

export class KrDiffViewer extends KrElement {
  static attrs = ['mode'];
  static css = `:host { display: block; container-type: inline-size; }
.dv { overflow: hidden; border-radius: 16px; }
.hd { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-bottom: 1px solid var(--kr-border); background: var(--kr-sunken); flex-wrap: wrap; }
.file { font-size: 13px; font-weight: 500; }
.sum { margin-right: auto; font-weight: 500; }
.scroll { overflow-x: auto; }
.diff { width: 100%; border-collapse: collapse; font: var(--kr-type-mono); }
.diff td { padding: 1px 8px; vertical-align: top; white-space: pre; }
.ln { width: 1%; color: var(--kr-muted); text-align: right; user-select: none; }
.mk { width: 1%; color: var(--kr-muted); }
.add, .code.add { background: var(--kr-diff-add-bg); color: var(--kr-diff-add-fg); }
.del, .code.del { background: var(--kr-diff-del-bg); color: var(--kr-diff-del-fg); }
.chg, .code.chg { background: var(--kr-diff-chg-bg); color: var(--kr-diff-chg-fg); }
.add .ln, .del .ln, .chg .ln, .add .mk, .del .mk, .chg .mk { color: inherit; }
.code.empty { background: var(--kr-sunken); }
.mode-split .scroll.inline { display: none; }
@container (max-width: 640px) {
  .mode-split .scroll.inline { display: block; }
  .mode-split .scroll.split { display: none; }
  .seg { display: none; }
}`;
  static render = render;
  model() { return { d: this.data ?? {}, mode: MODES.includes(this.attr('mode')) ? this.attr('mode') : 'inline' }; }
  onAction(action, el) {
    if (action !== 'mode') return;
    this.setAttribute('mode', el.dataset.mode);
    this.emit('kr-mode', { mode: el.dataset.mode });
  }
}

define(TAG, KrDiffViewer);
