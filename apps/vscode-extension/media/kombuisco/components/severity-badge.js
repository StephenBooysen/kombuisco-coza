// <kr-severity-badge level="critical">: Critical, High, Medium or Low as a word, plus one to four filled bars.
import { KrElement, define } from '../lib/base.js';
import { SEVERITY } from '../lib/vocab.js';

export const TAG = 'kr-severity-badge';

export function severity(level) {
  const s = SEVERITY[level] ?? SEVERITY.low;
  const bars = [4, 7, 10, 13].map((h, i) => `<span class="bar${i < s.bars ? ' on' : ''}" style="height:${h}px"></span>`).join('');
  return `<span class="pill ${s.tone} sev" part="badge" data-level="${level in SEVERITY ? level : 'low'}"><span class="bars" aria-hidden="true">${bars}</span><span>${s.label}</span></span>`;
}

export const SEVERITY_CSS = `.sev { padding-left: 10px; }
.bars { display: inline-flex; align-items: flex-end; gap: 2px; height: 13px; }
.bar { width: 3px; border-radius: 1px; border: 1px solid currentColor; background: transparent; }
.bar.on { background: currentColor; }`;

export const render = ({ level }) => severity(level);

export class KrSeverityBadge extends KrElement {
  static attrs = ['level'];
  static css = `:host { display: inline-flex; vertical-align: middle; } ${SEVERITY_CSS}`;
  static render = render;
  model() { return { level: this.attr('level', 'low') }; }
}

define(TAG, KrSeverityBadge);
