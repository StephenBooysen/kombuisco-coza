// <kr-teammate-chip name="Bo" job="Coding teammate" model="sonnet" state="working" ground="mint" hair="crop">: an
// illustrated avatar, name, model badge, state and job title. Slot "sub" replaces the job line. Teammates are colleagues:
// the state is a word ("Working"), with the live pulse, an hourglass or a clock beside it.
import { KrElement, define } from '../lib/base.js';
import { esc } from '../lib/format.js';
import { icon } from '../icons.js';
import { teammateAvatar } from '../lib/avatars.js';
import { TEAMMATE_STATES } from '../lib/vocab.js';
import { modelChip } from './model-badge.js';

export const TAG = 'kr-teammate-chip';
export const STATES = Object.keys(TEAMMATE_STATES);

export function stateWord(state) {
  const s = TEAMMATE_STATES[state];
  if (!s) return '';
  const mark = s.icon ? icon(s.icon, { size: 14 }) : '<span class="live" aria-hidden="true"></span>';
  return `<span class="tstate" data-state="${state}">${mark}${s.label}</span>`;
}

/** The chip markup, also used by the commons post, run card and approval gate. */
export function teammateChip({ name, job, model, state, ground, hair, size = 36, owner, slot = false }) {
  const sub = [job, owner ? `owner ${owner}` : ''].filter(Boolean).join(' · ');
  const subHtml = slot ? `<slot name="sub">${esc(sub)}</slot>` : esc(sub);
  return `<span class="tchip" part="chip">${teammateAvatar({ name, ground, hair, size, decorative: true })}`
    + `<span class="who"><span class="line1"><span class="nm">${esc(name)}<span class="sr">, teammate</span></span>`
    + `${model ? modelChip(model) : ''}${stateWord(state)}</span>`
    + `${sub || slot ? `<span class="jt">${subHtml}</span>` : ''}</span></span>`;
}

export const TEAMMATE_CSS = `.tstate { display: inline-flex; align-items: center; gap: 5px; font: var(--kr-type-caption); color: var(--kr-ink-2); }`;

export const render = (m) => teammateChip({ ...m, slot: true });

export class KrTeammateChip extends KrElement {
  static attrs = ['name', 'job', 'model', 'state', 'ground', 'hair', 'size', 'owner', 'show-model', 'teammate-id'];
  static css = `:host { display: inline-flex; min-width: 0; } ${TEAMMATE_CSS}`;
  static render = render;
  model() {
    return {
      name: this.attr('name', this.attr('teammate-id', 'Teammate')), job: this.attr('job'),
      model: this.attr('show-model') === 'false' ? '' : this.attr('model'), state: this.attr('state'),
      ground: this.attr('ground', 'mint'), hair: this.attr('hair', 'crop'), size: this.num('size', 36), owner: this.attr('owner'),
    };
  }
}

define(TAG, KrTeammateChip);
