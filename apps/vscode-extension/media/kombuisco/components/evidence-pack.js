// <kr-evidence-pack>: what a package carries to its gate (brief §7): a summary, stat tiles (stories, tests, coverage,
// cost), screenshots and risks.
// .data = { summary, stats: [{ label, value }], screenshots: [{ src, alt, caption }], risks: [{ text, level }] }
import { KrElement, define } from '../lib/base.js';
import { esc, safeUrl } from '../lib/format.js';
import { icon } from '../icons.js';
import { severity, SEVERITY_CSS } from './severity-badge.js';

export const TAG = 'kr-evidence-pack';

export function render({ d, heading }) {
  if (!d) return '';
  const stats = (d.stats ?? []).map((s) => `<div class="tile"><span class="cap">${esc(s.label)}</span><span class="stat">${esc(s.value)}</span></div>`).join('');
  const shots = (d.screenshots ?? []).map((s) => `<figure>${s.src
    ? `<img src="${esc(safeUrl(s.src))}" alt="${esc(s.alt ?? s.caption ?? '')}" loading="lazy">`
    : `<span class="ph" role="img" aria-label="${esc(s.alt ?? s.caption ?? 'Screenshot')}">${icon('image', { size: 22 })}</span>`}`
    + `<figcaption class="cap">${esc(s.caption ?? '')}</figcaption></figure>`).join('');
  const risks = (d.risks ?? []).map((r) => `<li><span class="warn-i">${icon('warning')}</span><span>${esc(r.text ?? r)}</span>${r.level ? severity(r.level) : ''}</li>`).join('');
  return `<section class="ep" part="evidence" aria-label="${esc(heading)}"><h3 class="st2">${esc(heading)}</h3>`
    + (d.summary ? `<p class="sum">${esc(d.summary)}</p>` : '')
    + (stats ? `<div class="stats">${stats}</div>` : '')
    + (shots ? `<div class="shots">${shots}</div>` : '')
    + (risks ? `<div class="risks"><span class="eyebrow">Risks</span><ul>${risks}</ul></div>` : '')
    + '</section>';
}

export class KrEvidencePack extends KrElement {
  static attrs = ['package-id', 'heading'];
  static css = `:host { display: block; container-type: inline-size; }
.ep { display: flex; flex-direction: column; gap: 14px; }
.sum { color: var(--kr-ink-2); }
.stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.shots { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
figure { margin: 0; display: flex; flex-direction: column; gap: 6px; }
figure img, .ph { width: 100%; aspect-ratio: 16 / 10; border-radius: 12px; border: 1px solid var(--kr-border); object-fit: cover; background: var(--kr-sunken); }
.ph { display: flex; align-items: center; justify-content: center; color: var(--kr-muted); }
.risks ul { display: flex; flex-direction: column; gap: 8px; margin-top: 6px; }
.risks li { display: flex; gap: 8px; align-items: center; font-size: 14.5px; color: var(--kr-ink-2); flex-wrap: wrap; }
@container (max-width: 560px) { .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } .shots { grid-template-columns: 1fr 1fr; } }
@container (max-width: 340px) { .shots { grid-template-columns: 1fr; } }
${SEVERITY_CSS}`;
  static render = render;
  model() { return { d: this.data, heading: this.attr('heading', 'Evidence') }; }
}

define(TAG, KrEvidencePack);
