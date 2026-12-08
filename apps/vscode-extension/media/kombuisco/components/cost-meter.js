// <kr-cost-meter label="Factory today" spent="0.29" budget="20">: label, "$x of $y" and a bar. Over budget the bar turns
// danger and the words say so (status is never colour alone).
import { KrElement, define } from '../lib/base.js';
import { esc, money, clamp } from '../lib/format.js';

export const TAG = 'kr-cost-meter';

export function meter({ label = 'Cost so far', spent = 0, budget = 0, currency = '$' }) {
  const s = Number(spent) || 0;
  const b = Number(budget) || 0;
  const over = b > 0 && s > b;
  const pct = b > 0 ? clamp((s / b) * 100, 0, 100) : 0;
  const text = `${money(s, currency)} of ${money(b, currency)}${over ? ' · over budget' : ''}`;
  return `<div class="cm${over ? ' over' : ''}" part="meter">`
    + `<div class="cap row"><span>${esc(label)}</span><span class="num val">${esc(text)}</span></div>`
    + `<div class="meter" role="meter" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${b}" aria-valuenow="${clamp(s, 0, b || s)}" aria-valuetext="${esc(text)}"><span style="width:${pct.toFixed(1)}%"></span></div>`
    + '</div>';
}

export const METER_CSS = `.cm { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.cm .row { display: flex; justify-content: space-between; gap: 8px; }
.cm .val { color: var(--kr-ink); }
.cm.over .val { color: var(--kr-danger); }
.cm.over .meter > span { background: var(--kr-meter-over); }`;

export const render = (m) => meter(m);

export class KrCostMeter extends KrElement {
  static attrs = ['label', 'spent', 'budget', 'currency'];
  static css = `:host { display: block; } ${METER_CSS}`;
  static render = render;
  model() {
    return { label: this.attr('label', 'Cost so far'), spent: this.num('spent'), budget: this.num('budget'), currency: this.attr('currency', '$') };
  }
}

define(TAG, KrCostMeter);
