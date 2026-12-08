// <kr-trace-chain>: where a record came from and where it goes (brief §3, "no dead ends"): a linked chain of records,
// each with ID, label and status. States: done (teal), current (accent outline), todo (dashed).
// .data = [{ id, label, status: 'done' | 'current' | 'todo', statusLabel, href }]
import { KrElement, define } from '../lib/base.js';
import { esc, safeUrl } from '../lib/format.js';
import { icon } from '../icons.js';

export const TAG = 'kr-trace-chain';
export const STATES = ['done', 'current', 'todo'];
const WORD = { done: 'Done', current: 'In progress', todo: 'Not started' };

export function render({ links }) {
  const items = links.map((r, i) => {
    const st = STATES.includes(r.status) ? r.status : 'todo';
    const tag = r.href ? 'a' : 'span';
    const href = r.href ? ` href="${esc(safeUrl(r.href))}"` : '';
    return `<li><${tag} class="node ${st}"${href}${st === 'current' ? ' aria-current="step"' : ''}>`
      + `<span class="mono id">${esc(r.id)}</span><span class="lb">${esc(r.label)}</span><span class="cap word">${esc(r.statusLabel || WORD[st])}</span></${tag}>`
      + `${i < links.length - 1 ? `<span class="mut-i">${icon('chevron-right', { size: 16 })}</span>` : ''}</li>`;
  }).join('');
  return `<ol class="chain" part="chain" aria-label="Traceability">${items}</ol>`;
}

export class KrTraceChain extends KrElement {
  static attrs = ['record-id'];
  static css = `:host { display: block; }
.chain { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.chain li { display: flex; align-items: center; gap: 6px; }
.node { display: flex; flex-direction: column; gap: 2px; padding: 8px 12px; border-radius: var(--kr-radius-control); border: 1.5px solid transparent;
  text-decoration: none; color: var(--kr-ink); min-width: 118px; }
a.node:hover .lb { text-decoration: underline; }
.node.done { background: var(--kr-teal-soft); }
.node.current { background: var(--kr-accent-tint); border-color: var(--kr-accent); }
.node.todo { background: transparent; border: 1.5px dashed var(--kr-border-strong); }
.id { font-size: 12px; color: var(--kr-muted); }
.lb { font-weight: 600; font-size: 13.5px; }
.word { font-weight: 500; }`;
  static render = render;
  model() { return { links: Array.isArray(this.data) ? this.data : (this.data?.links ?? []) }; }
}

define(TAG, KrTraceChain);
