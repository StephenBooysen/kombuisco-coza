// <kr-mark size="32" variant="mark|lockup">: the KombuisCo mark, drawn from its construction (brief §4): eleven stakes on a
// 12-point circle, the gap at six o'clock is the approval gate, the gate posts and centre are teal. The lockup adds the
// wordmark. Colours come from tokens, so the dark mark (lighter stakes and teal) follows the theme.
import { KrElement, define } from '../lib/base.js';
import { esc } from '../lib/format.js';

export const TAG = 'kr-mark';

export function markSvg(size = 32, label = 'KombuisCo') {
  const stakes = [];
  for (let i = 0; i < 12; i += 1) {
    if (i === 6) continue; // the gate: never close the ring
    const post = i === 5 || i === 7;
    const h = post ? 12.5 : 11;
    stakes.push(`<rect x="-2.7" y="${-h / 2}" width="5.4" height="${h}" rx="2.7" transform="rotate(${i * 30} 24 24) translate(24 7.2)" style="fill:${post ? 'var(--kr-teal)' : 'var(--kr-mark-stake)'}"/>`);
  }
  const a11y = label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"';
  return `<svg class="mark" part="mark" viewBox="0 0 48 48" width="${size}" height="${size}" ${a11y} focusable="false">${stakes.join('')}`
    + '<circle cx="24" cy="24" r="7.2" style="fill:var(--kr-teal)" fill-opacity="0.85"/></svg>';
}

export function render({ size, variant, label }) {
  if (variant !== 'lockup') return markSvg(size, label);
  return `<span class="lockup" part="lockup" role="img" aria-label="${esc(label || 'KombuisCo Software Factory')}" style="gap:${Math.round(size * 0.38)}px">`
    + `${markSvg(size, '')}<span class="words" aria-hidden="true"><span class="wm" style="font-size:${Math.round(size * 0.62)}px">KombuisCo</span>`
    + `<span class="sub" style="font-size:${Math.max(9, Math.round(size * 0.2))}px">Software Factory</span></span></span>`;
}

export class KrMark extends KrElement {
  static attrs = ['size', 'variant', 'label'];
  static css = `:host { display: inline-flex; vertical-align: middle; }
.lockup { display: inline-flex; align-items: center; }
.words { display: flex; flex-direction: column; line-height: 1; }
.wm { font-family: var(--kr-font-display); font-weight: 800; letter-spacing: -0.03em; color: var(--kr-ink); }
.sub { font-family: var(--kr-font-body); font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--kr-muted); margin-top: 3px; }`;
  static render = render;
  model() { return { size: this.num('size', 32), variant: this.attr('variant', 'mark'), label: this.attr('label') }; }
}

define(TAG, KrMark);
