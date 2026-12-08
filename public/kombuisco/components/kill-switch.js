// <kr-kill-switch scope="all" label="Stop all runs">: a danger button that asks before it acts (brief §7). The question
// is shown inline (never a browser dialog); "Stop now" fires kr-kill { scope }, Cancel puts the button back. Focus lands on
// Cancel, so a stray Enter does not stop the factory. `confirming` starts it with the question showing.
import { KrElement, define } from '../lib/base.js';
import { esc } from '../lib/format.js';
import { icon } from '../icons.js';

export const TAG = 'kr-kill-switch';
export const STATES = ['ready', 'confirm'];

export function render({ label, confirm, question, block }) {
  if (confirm) {
    return `<div class="ks ask" part="kill-switch" role="group" aria-label="${esc(label)}"><p class="q" id="q">${esc(question)}</p>`
      + `<div class="row"><button class="btn btn-danger btn-sm" type="button" data-action="confirm" data-key="confirm" aria-describedby="q">${icon('stop', { size: 16 })}Stop now</button>`
      + '<button class="btn btn-sm" type="button" data-action="cancel" data-key="cancel">Cancel</button></div></div>';
  }
  return `<button class="btn btn-danger${block ? ' btn-block' : ''}" part="kill-switch" type="button" data-action="ask" data-key="ask">${icon('stop')}${esc(label)}</button>`;
}

export class KrKillSwitch extends KrElement {
  static attrs = ['scope', 'label', 'question', 'block', 'confirming'];
  static css = `:host { display: block; }
.ks { display: flex; flex-direction: column; gap: 8px; padding: 12px; border-radius: 12px; border: 1px solid var(--kr-danger); background: var(--kr-tone-bad-bg); }
.q { color: var(--kr-tone-bad-fg); font-weight: 600; font-size: 14px; }
.row { display: flex; gap: 8px; flex-wrap: wrap; }
.ask .btn { background: var(--kr-surface); }
.ask .btn-danger:hover { background: var(--kr-danger); color: var(--kr-on-accent); }`;
  static render = render;
  model() {
    const label = this.attr('label', 'Stop all runs');
    return { label, confirm: this._confirm ?? this.flag('confirming'), block: this.flag('block'),
      question: this.attr('question', 'Stop every run now? Teammates pause until someone resumes the factory.') };
  }
  onAction(action) {
    if (action === 'ask') { this._confirm = true; this.update(); this.shadowRoot.querySelector('[data-key="cancel"]')?.focus(); }
    if (action === 'cancel') { this._confirm = false; this.update(); this.shadowRoot.querySelector('[data-key="ask"]')?.focus(); }
    if (action === 'confirm') { this._confirm = false; this.update(); this.emit('kr-kill', { scope: this.attr('scope', 'all') }); }
  }
}

define(TAG, KrKillSwitch);
