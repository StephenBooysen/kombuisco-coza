// <kr-status-pill status="waiting-for-approval" label="…">: a status as a word plus an icon in a soft fill (brief §7).
import { KrElement, define } from '../lib/base.js';
import { esc } from '../lib/format.js';
import { icon } from '../icons.js';
import { statusOf } from '../lib/vocab.js';

export const TAG = 'kr-status-pill';

/** The pill markup, also used inside other elements. */
export function pill(status, label) {
  const s = statusOf(status);
  return `<span class="pill ${s.tone}" part="pill" data-status="${esc(status)}">${icon(s.icon, { size: 14 })}<span>${esc(label || s.label)}</span></span>`;
}

export const render = ({ status, label }) => pill(status, label);

export class KrStatusPill extends KrElement {
  static attrs = ['status', 'label'];
  static css = ':host { display: inline-flex; vertical-align: middle; }';
  static render = render;
  model() { return { status: this.attr('status', 'draft'), label: this.attr('label') || this.textContent.trim() }; }
}

define(TAG, KrStatusPill);
