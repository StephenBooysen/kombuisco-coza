// <kr-readiness-checks>: pass and fail checks, each with its reason and a "Must pass" chip, under a summary pill
// ("6 of 7 pass"). Every row says Pass or Fail in words.
// .data = [{ name, passed, mustPass, reason }]
import { KrElement, define } from '../lib/base.js';
import { esc } from '../lib/format.js';
import { icon } from '../icons.js';

export const TAG = 'kr-readiness-checks';
export const STATES = ['pass', 'fail'];

export function summary(checks) {
  const passed = checks.filter((c) => c.passed).length;
  const failingMust = checks.filter((c) => c.mustPass && !c.passed).length;
  return { passed, total: checks.length, failingMust, allPass: passed === checks.length };
}

export function render({ checks, heading }) {
  const s = summary(checks);
  const text = `${s.passed} of ${s.total} pass${s.failingMust ? ` · ${s.failingMust} must-pass failing` : ''}`;
  const rows = checks.map((c) => `<li class="check ${c.passed ? 'pass' : 'fail'}">`
    + `<span class="${c.passed ? 'ok-i' : 'bad-i'}">${icon(c.passed ? 'check-circle' : 'x-circle', { size: 20 })}</span>`
    + `<span class="body"><span class="nm">${esc(c.name)}</span>${c.reason ? `<span class="cap why">${esc(c.reason)}</span>` : ''}</span>`
    + `<span class="end">${c.mustPass ? '<span class="chip">Must pass</span>' : ''}<span class="pill ${c.passed ? 'ok' : 'bad'}">${icon(c.passed ? 'check' : 'x', { size: 14 })}${c.passed ? 'Pass' : 'Fail'}</span></span></li>`).join('');
  return `<section class="rcks" part="checks" aria-label="${esc(heading)}"><div class="hd"><h3 class="st2">${esc(heading)}</h3>`
    + `<span class="pill ${s.allPass ? 'ok' : 'bad'}">${icon(s.allPass ? 'check-circle' : 'x-circle', { size: 14 })}${esc(text)}</span></div>`
    + `<ul>${rows}</ul></section>`;
}

export const CHECKS_CSS = `.hd { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 4px; }
.check { display: grid; grid-template-columns: 24px minmax(0, 1fr) auto; gap: 12px; align-items: start; padding: 12px 0; border-bottom: 1px solid var(--kr-divider); }
.check:last-child { border-bottom: 0; }
.body { display: flex; flex-direction: column; gap: 2px; }
.nm { font-weight: 600; font-size: 15px; }
.why { font-weight: 500; }
.end { display: inline-flex; gap: 6px; align-items: center; flex-wrap: wrap; justify-content: flex-end; }`;

export class KrReadinessChecks extends KrElement {
  static attrs = ['heading'];
  static css = `:host { display: block; } ${CHECKS_CSS}`;
  static render = render;
  model() { return { checks: Array.isArray(this.data) ? this.data : (this.data?.checks ?? []), heading: this.attr('heading', 'Readiness checks') }; }
}

define(TAG, KrReadinessChecks);
