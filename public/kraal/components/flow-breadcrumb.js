// <kr-flow-breadcrumb stage="design" at-gate compact>: the delivery flow on every work item (brief §6):
// Product › gate › Design › gate › Build › gate › Ops › go-live gate › Production. Done stages are teal-soft with a check;
// the current stage has an accent outline and "· in progress"; at a gate, the gate shows its icon and name. Passed gates
// show a teal gate icon. `at-gate` (boolean, or a gate id) means the item waits at the gate after `stage`. `compact`
// hides gate labels (side panel); screen readers still hear them.
import { KrElement, define } from '../lib/base.js';
import { icon } from '../icons.js';
import { STAGES, STAGE_LABELS, GATES, GATE_AFTER } from '../lib/vocab.js';

export const TAG = 'kr-flow-breadcrumb';

export function render({ stage, atGate, compact }) {
  const all = [...STAGES, 'production'];
  const idx = Math.max(0, all.indexOf(stage));
  const items = [];
  STAGES.forEach((s, i) => {
    const gate = GATE_AFTER[s];
    const g = GATES[gate];
    let cls = '';
    let extra = '';
    if (i < idx || (i === idx && atGate)) cls = 'done';
    else if (i === idx) { cls = 'cur'; extra = '<span class="ip"> · in progress</span>'; }
    const stageIcon = cls === 'done' ? icon('check', { size: 16 }) : '';
    const sr = cls === 'done' ? ' · done' : cls === 'cur' ? ' · you are here' : '';
    items.push(`<li><span class="fs ${cls}"${cls === 'cur' ? ' aria-current="step"' : ''}>${stageIcon}${STAGE_LABELS[s]}${extra}${sr && cls !== 'cur' ? `<span class="sr">${sr}</span>` : ''}</span></li>`);
    if (i === idx && atGate) {
      items.push(`<li><span class="fs cur gate" aria-current="step">${icon('gate', { size: 16 })}<span class="${compact ? 'sr' : ''}">${g.label}</span><span class="sr"> · you are here</span></span></li>`);
    } else {
      const passed = i < idx;
      items.push(`<li><span class="fg${passed ? ' done' : ''}" title="${g.label}${passed ? ' · passed' : ''}">${icon('gate', { size: 16 })}<span class="sr">${g.label}${passed ? ' · passed' : ''}</span></span></li>`);
    }
  });
  const live = stage === 'production';
  items.push(`<li><span class="fs${live ? ' done' : ''}"${live ? ' aria-current="step"' : ''}>${icon('production', { size: 16 })}Production${live ? '<span class="sr"> · live</span>' : ''}</span></li>`);
  return `<ol class="flow${compact ? ' compact' : ''}" part="flow" aria-label="Delivery flow">${items.join('')}</ol>`;
}

export class KrFlowBreadcrumb extends KrElement {
  static attrs = ['stage', 'at-gate', 'compact'];
  static css = `:host { display: block; }
.flow { margin: 0; padding: 6px; display: flex; align-items: center; gap: 4px; background: var(--kr-surface); border: 1px solid var(--kr-border);
  border-radius: 14px; flex-wrap: wrap; }
.flow li { display: flex; align-items: center; gap: 4px; }
.fs { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 10px; font: 600 13.5px/1 var(--kr-font-body); color: var(--kr-muted); }
.fs.done { color: var(--kr-teal-soft-text); background: var(--kr-teal-soft); }
.fs.cur { color: var(--kr-ink); background: var(--kr-accent-tint); box-shadow: inset 0 0 0 1.5px var(--kr-accent); }
.fs.cur.gate .icon { color: var(--kr-accent); }
.ip { font-weight: 500; color: var(--kr-ink-2); }
.fg { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; color: var(--kr-muted); }
.fg.done { color: var(--kr-teal); }
.compact .fs { padding: 0 8px; }
.compact .ip { display: none; }`;
  static render = render;
  model() {
    const raw = this.getAttribute('at-gate');
    let stage = this.attr('stage', 'product');
    let atGate = raw !== null && raw !== 'false';
    if (raw && GATES[raw]) { stage = GATES[raw].after; atGate = true; }
    return { stage, atGate, compact: this.flag('compact') };
  }
}

define(TAG, KrFlowBreadcrumb);
