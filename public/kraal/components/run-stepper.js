// <kr-run-stepper>: a run's stations in a horizontal stepper with the model and cost under each (brief §7). States per
// station: done (teal check), current (accent, turning; still under reduced motion), failed (danger), skipped (dashed),
// todo. In a narrow container it becomes a vertical list.
// .data = { stations: [{ name, state, model, cost }] }
import { KrElement, define } from '../lib/base.js';
import { esc, money } from '../lib/format.js';
import { icon } from '../icons.js';
import { MODELS } from '../lib/vocab.js';

export const TAG = 'kr-run-stepper';
export const STATES = { done: { word: 'Done', icon: 'check-circle' }, current: { word: 'In progress', icon: 'in-progress' },
  failed: { word: 'Failed', icon: 'x-circle' }, skipped: { word: 'Skipped', icon: null }, todo: { word: 'To do', icon: null } };

export function render({ stations }) {
  const items = stations.map((s, i) => {
    const st = STATES[s.state] ? s.state : 'todo';
    const mark = STATES[st].icon ? icon(STATES[st].icon, { size: 20 }) : '<span class="ring" aria-hidden="true"></span>';
    const model = s.model ? (MODELS[s.model]?.label ?? s.model) : '';
    const sub = [model, s.cost !== undefined ? money(s.cost) : ''].filter(Boolean).join(' · ');
    return `<li class="st ${st}"${st === 'current' ? ' aria-current="step"' : ''}><span class="mk">${mark}</span>`
      + `<span class="txt"><span class="nm">${esc(s.name)}</span><span class="cap word">${STATES[st].word}</span>`
      + `${sub ? `<span class="cap sub num">${esc(sub)}</span>` : ''}</span>${i < stations.length - 1 ? '<span class="line" aria-hidden="true"></span>' : ''}</li>`;
  }).join('');
  return `<ol class="stepper" part="stepper" aria-label="Run stations">${items}</ol>`;
}

export class KrRunStepper extends KrElement {
  static attrs = ['run-id'];
  static css = `:host { display: block; container-type: inline-size; }
.stepper { display: flex; flex-wrap: wrap; row-gap: 14px; padding: 4px 2px; }
.st { flex: 1 1 0; min-width: 92px; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; position: relative; padding-right: 8px; }
.mk { width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; color: var(--kr-muted); background: var(--kr-surface); position: relative; z-index: 1; }
.done .mk { color: var(--kr-step-done); }
.current .mk { color: var(--kr-step-current); }
.current .mk .icon { animation: kr-spin 1.2s linear infinite; }
.failed .mk { color: var(--kr-step-failed); }
.ring { width: 16px; height: 16px; border-radius: 50%; border: 2px solid var(--kr-border-strong); }
.skipped .ring { border-style: dashed; }
.line { position: absolute; left: 28px; right: 4px; top: 12px; height: 2px; background: var(--kr-border); }
.done .line { background: var(--kr-step-done); }
.txt { display: flex; flex-direction: column; gap: 1px; }
.nm { font-weight: 600; font-size: 14px; }
.current .nm { color: var(--kr-ink); }
.skipped .nm, .todo .nm { color: var(--kr-muted); }
.word { font-weight: 500; }
@keyframes kr-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .current .mk .icon { animation: none; } }
@container (max-width: 520px) {
  .stepper { flex-direction: column; gap: 10px; overflow: visible; }
  .st { flex-direction: row; align-items: flex-start; gap: 10px; min-width: 0; }
  .line { display: none; }
}`;
  static render = render;
  model() { return { stations: this.data?.stations ?? [] }; }
}

define(TAG, KrRunStepper);
