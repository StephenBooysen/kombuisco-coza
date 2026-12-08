// <kr-run-card>: one Factory run (brief §7): run ID, status or Needs you, task title, optional last tool call (mono), a
// segment per station, the teammate, model badge and cost so far. States: queued, in-progress, needs-you.
// .data = { id, status, title, href, lastTool, stations: 9, done: 4, at: 'approve', failed: false,
//           teammate: { name, ground, hair }, model, cost }
import { KrElement, define } from '../lib/base.js';
import { esc, money, safeUrl } from '../lib/format.js';
import { teammateAvatar } from '../lib/avatars.js';
import { pill } from './status-pill.js';
import { modelChip } from './model-badge.js';

export const TAG = 'kr-run-card';
export const STATES = ['queued', 'in-progress', 'needs-you'];

export function render({ d }) {
  if (!d) return '';
  const total = d.stations ?? 9;
  const done = Math.min(d.done ?? 0, total);
  const status = STATES.includes(d.status) ? d.status : 'queued';
  const segs = Array.from({ length: total }, (_, i) => {
    const cls = i < done ? 'done' : (i === done && status !== 'queued' ? (d.failed ? 'failed' : 'cur') : 'todo');
    return `<li class="seg ${cls}"></li>`;
  }).join('');
  const where = d.at ? `, at ${d.at}` : '';
  const tag = d.href ? 'a' : 'article';
  const href = d.href ? ` href="${esc(safeUrl(d.href))}"` : '';
  return `<${tag} class="card run" part="card"${href}>`
    + `<div class="top"><span class="mono id">run ${esc(d.id)}</span>${pill(status)}</div>`
    + `<span class="title">${esc(d.title)}</span>`
    + (d.lastTool ? `<span class="mono tool">${esc(d.lastTool)}</span>` : '')
    + `<ol class="bar" aria-label="Stations: ${done} of ${total} done${esc(where)}">${segs}</ol>`
    + `<div class="cap foot"><span class="who">${d.teammate ? teammateAvatar({ ...d.teammate, size: 20 }) : ''}`
    + `${d.at ? `At ${esc(d.at)}` : esc(status === 'queued' ? 'Queued' : '')}${d.model ? ` · ${modelChip(d.model)}` : ''}</span>`
    + `${d.cost !== undefined ? `<span class="num cost">${money(d.cost)} so far</span>` : ''}</div>`
    + `</${tag}>`;
}

export class KrRunCard extends KrElement {
  static attrs = ['run-id'];
  static css = `:host { display: block; max-width: 340px; }
.run { display: flex; flex-direction: column; gap: 10px; padding: 14px; text-decoration: none; color: var(--kr-ink); border-radius: 16px; }
a.run:hover { box-shadow: var(--kr-shadow-hover); }
.top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.id { font-size: 12.5px; color: var(--kr-muted); }
.title { font-weight: 600; }
.tool { font-size: 12px; color: var(--kr-ink-2); background: var(--kr-sunken); border-radius: 8px; padding: 6px 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bar { display: flex; gap: 3px; }
.seg { flex: 1; height: 6px; border-radius: 3px; background: var(--kr-step-todo); }
.seg.done { background: var(--kr-step-done); }
.seg.cur { background: var(--kr-step-current); }
.seg.failed { background: var(--kr-step-failed); }
.foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
.who { display: inline-flex; gap: 6px; align-items: center; }
.cost { color: var(--kr-ink); }`;
  static render = render;
  model() { return { d: this.data }; }
}

define(TAG, KrRunCard);
