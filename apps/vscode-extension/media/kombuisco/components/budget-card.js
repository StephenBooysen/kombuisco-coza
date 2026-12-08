// <kr-budget-card state="accepting|paused" spent="0.29" budget="20" label="Factory spend today">: the card at the foot of
// the rail (brief §6): the factory's status, its spend meter and the Stop all runs kill switch. Paused shows Resume work
// (fires kr-resume) in place of the kill switch. `readonly` (K08) shows the state and the spend without either button,
// for someone who may not stop the factory.
import { KrElement, define } from '../lib/base.js';
import { esc } from '../lib/format.js';
import { icon } from '../icons.js';
import { pill } from './status-pill.js';
import { meter, METER_CSS } from './cost-meter.js';
import './kill-switch.js';

export const TAG = 'kr-budget-card';
export const STATES = ['accepting', 'paused'];

export function render({ state, spent, budget, label, scope, readonly }) {
  const paused = state === 'paused';
  const action = readonly ? ''
    : paused ? `<button class="btn btn-sm" type="button" data-action="resume" data-key="resume">${icon('play', { size: 16 })}Resume work</button>`
      : `<kr-kill-switch scope="${esc(scope)}" block></kr-kill-switch>`;
  return `<section class="bc" part="card" aria-label="Factory status">${pill(paused ? 'paused' : 'accepting')}`
    + (paused ? '<p class="cap why">No new runs start until someone resumes work.</p>' : '')
    + meter({ label, spent, budget })
    + action
    + '</section>';
}

export class KrBudgetCard extends KrElement {
  static attrs = ['state', 'spent', 'budget', 'label', 'scope', 'readonly'];
  static css = `:host { display: block; }
.bc { display: flex; flex-direction: column; gap: 12px; padding: 14px; border-radius: 16px; background: var(--kr-surface); border: 1px solid var(--kr-border); }
.bc > .pill { align-self: flex-start; }
.why { font-weight: 500; }
${METER_CSS}`;
  static render = render;
  model() {
    return { state: STATES.includes(this.attr('state')) ? this.attr('state') : 'accepting', spent: this.num('spent'), budget: this.num('budget'),
      label: this.attr('label', 'Factory spend today'), scope: this.attr('scope', 'all'), readonly: this.flag('readonly') };
  }
  onAction(action) { if (action === 'resume') this.emit('kr-resume', { scope: this.attr('scope', 'all') }); }
}

define(TAG, KrBudgetCard);
